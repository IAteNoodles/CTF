"""
LangGraph Agent Orchestrator
Ollama orchestrates and calls Gemini for tool execution when needed
Falls back to Ollama with tools if Gemini fails
"""

import os
from typing import Annotated, TypedDict, Sequence
from dotenv import load_dotenv

from langchain_core.messages import BaseMessage, HumanMessage, AIMessage, ToolMessage
from langchain_ollama import ChatOllama
from langchain_google_genai import ChatGoogleGenerativeAI
from langgraph.graph import StateGraph, END
from langgraph.prebuilt import ToolNode
from langgraph.graph.message import add_messages

from tools import ALL_TOOLS

# Load environment variables
load_dotenv()


class AgentState(TypedDict):
    """State for the agent graph."""
    messages: Annotated[Sequence[BaseMessage], add_messages]
    use_fallback: bool  # Track if we should use Ollama fallback


class CTFAgent:
    """CTF Agent - Ollama orchestrates, Gemini executes tools, Ollama fallback if Gemini fails."""
    
    def __init__(self):
        # Initialize Ollama for orchestration and reasoning
        self.ollama = ChatOllama(
            model=os.getenv("OLLAMA_MODEL", "llama3.2:3b"),
            base_url=os.getenv("OLLAMA_HOST", "http://localhost:11434"),
            temperature=0.1,
        )
        
        # Initialize Ollama with tool calling as fallback
        # Using a more capable model for tool calling if available
        self.ollama_with_tools = ChatOllama(
            model=os.getenv("OLLAMA_TOOL_MODEL", "llama3.2:3b"),
            base_url=os.getenv("OLLAMA_HOST", "http://localhost:11434"),
            temperature=0,
        ).bind_tools(ALL_TOOLS)
        
        # Try to initialize Gemini with tool calling capabilities
        self.gemini_available = False
        try:
            api_key = os.getenv("GOOGLE_API_KEY")
            if api_key and api_key != "your_gemini_api_key_here":
                self.gemini = ChatGoogleGenerativeAI(
                    model="gemini-2.0-flash-exp",
                    temperature=0,
                    google_api_key=api_key,
                )
                self.gemini_with_tools = self.gemini.bind_tools(ALL_TOOLS)
                self.gemini_available = True
                print("✓ Gemini initialized successfully")
            else:
                print("⚠ Gemini API key not configured, using Ollama fallback")
        except Exception as e:
            print(f"⚠ Gemini initialization failed: {e}, using Ollama fallback")
            self.gemini_available = False
        
        # Create tool node for executing tool calls
        self.tool_node = ToolNode(ALL_TOOLS)
        
        # Build the graph
        self.graph = self._build_graph()
    
    def _build_graph(self):
        """Build the LangGraph workflow: Ollama -> Gemini/Ollama (with tools) -> Tools."""
        workflow = StateGraph(AgentState)
        
        # Add nodes
        workflow.add_node("ollama_orchestrator", self._ollama_node)
        workflow.add_node("tool_agent", self._tool_agent_node)  # Gemini or Ollama with tools
        workflow.add_node("tools", self.tool_node)
        
        # Set entry point
        workflow.set_entry_point("ollama_orchestrator")
        
        # Flow: Ollama decides whether to call tool agent
        workflow.add_conditional_edges(
            "ollama_orchestrator",
            self._should_call_tool_agent,
            {
                "call_tool_agent": "tool_agent",
                "end": END,
            }
        )
        
        # Tool agent decides whether to use tools
        workflow.add_conditional_edges(
            "tool_agent",
            self._should_use_tools,
            {
                "use_tools": "tools",
                "end": END,
            }
        )
        
        # After tools execute, go back to tool agent for final response
        workflow.add_edge("tools", "tool_agent")
        
        return workflow.compile()
    
    def _ollama_node(self, state: AgentState) -> AgentState:
        """Ollama orchestrates: analyzes query and decides if tools are needed."""
        messages = state["messages"]
        
        # Create system prompt for Ollama to act as orchestrator
        system_prompt = """You are a CTF (Capture The Flag) expert orchestrator. 

When a user asks a question:
1. If the query requires encoding/decoding, cipher operations, or data transformations, respond with EXACTLY: "CALL_TOOLS"
2. If the query is a general question, greeting, or doesn't need tools, provide a helpful direct response.

Examples that need tools (respond "CALL_TOOLS"):
- "Decode this Base64: SGVsbG8="
- "What is the ROT13 of hello?"
- "Convert hex 48656c6c6f to text"
- "Decrypt caesar cipher: Uryyb"

Examples that don't need tools (respond directly):
- "Hello, how are you?"
- "What is a Caesar cipher?"
- "Explain what ROT13 is"
- "What tools are available?"

Be decisive and clear."""
        
        ollama_messages = [
            HumanMessage(content=system_prompt),
            *messages
        ]
        
        response = self.ollama.invoke(ollama_messages)
        
        # Store Ollama's decision
        state["messages"].append(AIMessage(
            content=response.content,
            name="ollama_orchestrator"
        ))
        
        # Initialize fallback flag
        if "use_fallback" not in state:
            state["use_fallback"] = False
        
        return state
    
    def _tool_agent_node(self, state: AgentState) -> AgentState:
        """Tool agent (Gemini or Ollama fallback) handles tool calling and execution."""
        messages = state["messages"]
        
        # Get the original user query (first HumanMessage)
        user_query = None
        for msg in messages:
            if isinstance(msg, HumanMessage):
                # Skip system prompts
                if not msg.content.startswith("You are a CTF"):
                    user_query = msg.content
                    break
        
        if not user_query:
            return state
        
        # Create context for tool agent with CTF expertise
        system_prompt = f"""You are a CTF (Capture The Flag) and forensics expert with access to specialized tools.

User query: {user_query}

Use the available tools to solve the user's request. After using tools, provide a clear, concise response with the results."""
        
        # Build message list for tool agent (include tool results if any)
        agent_messages = [HumanMessage(content=system_prompt)]
        
        # Include any tool messages from previous iterations
        for msg in messages:
            if isinstance(msg, ToolMessage):
                agent_messages.append(msg)
        
        # Try Gemini first, fall back to Ollama if it fails
        try:
            if self.gemini_available and not state.get("use_fallback", False):
                response = self.gemini_with_tools.invoke(agent_messages)
                state["messages"].append(response)
            else:
                # Use Ollama with tools as fallback
                response = self.ollama_with_tools.invoke(agent_messages)
                state["messages"].append(response)
                state["use_fallback"] = True
        except Exception as e:
            # If Gemini fails, fall back to Ollama
            print(f"⚠ Primary tool agent failed ({str(e)[:100]}), using Ollama fallback")
            try:
                response = self.ollama_with_tools.invoke(agent_messages)
                state["messages"].append(response)
                state["use_fallback"] = True
            except Exception as fallback_error:
                # If both fail, add error message
                error_msg = f"Tool agent error: {str(fallback_error)}"
                state["messages"].append(AIMessage(
                    content=f"I encountered an error accessing the tools. Error: {error_msg}",
                    name="error"
                ))
        
        return state
    
    def _should_call_tool_agent(self, state: AgentState) -> str:
        """Check if Ollama decided to call the tool agent."""
        messages = state["messages"]
        last_message = messages[-1]
        
        if isinstance(last_message, AIMessage) and last_message.name == "ollama_orchestrator":
            if "CALL_TOOLS" in last_message.content:
                return "call_tool_agent"
        
        return "end"
    
    def _should_use_tools(self, state: AgentState) -> str:
        """Check if Gemini requested tool calls."""
        messages = state["messages"]
        last_message = messages[-1]
        
        # If Gemini made tool calls, execute them
        if hasattr(last_message, 'tool_calls') and last_message.tool_calls:
            return "use_tools"
        
        # Otherwise, we're done
        return "end"
    
    def run(self, query: str) -> dict:
        """
        Run the agent with a query.
        
        Flow:
        1. Ollama analyzes query and decides if tools are needed
        2. If tools needed, calls tool agent (Gemini or Ollama fallback)
        3. Tool agent executes appropriate tools
        4. Tool agent provides final response with results
        
        Args:
            query: User's question or task
            
        Returns:
            Dictionary with response and execution details
        """
        initial_state = {
            "messages": [HumanMessage(content=query)],
            "use_fallback": False
        }
        
        # Increase recursion limit to handle complex tool interactions
        config = {"recursion_limit": 50}
        result = self.graph.invoke(initial_state, config=config)
        
        # Extract the final response
        messages = result["messages"]
        used_fallback = result.get("use_fallback", False)
        
        # Get components
        tool_results = []
        final_response = ""
        ollama_decision = ""
        
        for msg in messages:
            if isinstance(msg, AIMessage):
                if hasattr(msg, 'name') and msg.name == "ollama_orchestrator":
                    ollama_decision = msg.content
                    # If Ollama gave direct response, use it
                    if "CALL_TOOLS" not in msg.content:
                        final_response = msg.content
                elif hasattr(msg, 'name') and msg.name == "error":
                    final_response = msg.content
                elif not hasattr(msg, 'tool_calls') or not msg.tool_calls:
                    # This is tool agent's final response
                    if msg.content and not final_response:
                        final_response = msg.content
            elif isinstance(msg, ToolMessage):
                tool_results.append({
                    "tool": msg.name,
                    "result": msg.content
                })
        
        # If no final response but we have tool results, format them
        if not final_response and tool_results:
            final_response = "\n\n".join([
                f"**{tr['tool']}:**\n{tr['result']}" 
                for tr in tool_results
            ])
        
        return {
            "query": query,
            "reasoning": ollama_decision if "CALL_TOOLS" in ollama_decision else None,
            "tool_results": tool_results,
            "response": final_response,
            "success": True,
            "used_fallback": used_fallback
        }


# Global agent instance
_agent = None


def get_agent() -> CTFAgent:
    """Get or create the global agent instance."""
    global _agent
    if _agent is None:
        _agent = CTFAgent()
    return _agent
