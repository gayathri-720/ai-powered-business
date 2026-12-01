import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowUpRight, BarChart3, Bell, Check, ChevronDown, ChevronRight,
  Cloud, FileSpreadsheet, FolderOpen, Image, LayoutDashboard, Lightbulb, Mail,
  Menu, MessageCircle, MessageSquare, MoreHorizontal, Palette, Paperclip, Plus,
  Search, Send, Settings, ShieldCheck, Sparkles, Target, TrendingUp, WandSparkles,
  X, Zap, LoaderCircle, AlertCircle, Trash2
} from "lucide-react";
import { checkBackend, runBusinessTool, sendChatMessage } from "./services/api";

const navGroups = [
  { label: "WORKSPACE", items: [
    { id: "dashboard", label: "Overview", icon: LayoutDashboard },
    { id: "chat", label: "AI Chat", icon: MessageSquare }
  ]},
  { label: "AI TOOLS", items: [
    { id: "marketing", label: "Marketing AI", icon: Target },
    { id: "branding", label: "Branding AI", icon: Palette },
    { id: "banner", label: "Banner Studio", icon: Image },
    { id: "analysis", label: "Business Analysis", icon: BarChart3 }
  ]},
  { label: "INTEGRATIONS", items: [
    { id: "connectors", label: "Connectors", icon: Zap }
  ]}
];

const toolCards = [
  { id: "marketing", title: "Marketing AI", desc: "Plan campaigns, write content and grow your audience.", icon: Target, tint: "violet", tag: "STRATEGY" },
  { id: "branding", title: "Branding AI", desc: "Build a memorable identity, voice and brand direction.", icon: Palette, tint: "pink", tag: "IDENTITY" },
  { id: "banner", title: "Banner Studio", desc: "Create campaign concepts and social design briefs.", icon: Image, tint: "blue", tag: "CREATIVE" },
  { id: "analysis", title: "Business Analysis", desc: "Turn business data into useful insights and actions.", icon: BarChart3, tint: "green", tag: "INSIGHTS" }
];

const connectorItems = [
  { name: "Gmail", detail: "Read, draft and send business emails", icon: Mail, color: "gmail" },
  { name: "Canva", detail: "Create and edit branded designs", icon: Palette, color: "canva" },
  { name: "Google Drive", detail: "Access briefs, documents and assets", icon: FolderOpen, color: "drive" },
  { name: "Google Sheets", detail: "Analyze sales and marketing spreadsheets", icon: FileSpreadsheet, color: "sheets" }
];

const toolConfig = {
  marketing: {
    icon: Target, label: "MARKETING WORKSPACE", title: "Make your marketing work harder.",
    desc: "Build a clear strategy, create compelling content and reach the right audience.",
    fields: [{ key: "product", label: "What are you promoting?", placeholder: "e.g. A new organic skincare range" }, { key: "audience", label: "Who is your target audience?", placeholder: "e.g. Women aged 20–35" }, { key: "goal", label: "What is your main goal?", placeholder: "e.g. Increase awareness and sales" }],
    action: "Generate marketing plan", prompts: ["30-day marketing plan", "Social media content calendar", "Ad copy and campaign ideas"]
  },
  branding: {
    icon: Palette, label: "BRAND IDENTITY WORKSPACE", title: "Build a brand people remember.",
    desc: "Find your voice, define your positioning and create a consistent brand identity.",
    fields: [{ key: "name", label: "Business or brand name", placeholder: "e.g. Bloom & Co." }, { key: "business", label: "What does your business do?", placeholder: "Describe your products or services" }, { key: "personality", label: "What feeling should your brand create?", placeholder: "e.g. Modern, warm and trustworthy" }],
    action: "Create brand direction", prompts: ["Brand name ideas", "Taglines and slogans", "Brand voice guide"]
  },
  banner: {
    icon: Image, label: "CREATIVE WORKSPACE", title: "Turn your next idea into a visual.",
    desc: "Prepare creative concepts and design briefs for social posts, ads and promotions.",
    fields: [{ key: "design", label: "What design do you need?", placeholder: "e.g. Instagram product launch banner" }, { key: "message", label: "Main headline or message", placeholder: "Enter the text for your design" }, { key: "style", label: "Style and brand colors", placeholder: "e.g. Minimal, purple and white" }],
    action: "Create design brief", prompts: ["Instagram post concept", "Sale promotion banner", "YouTube thumbnail brief"]
  },
  analysis: {
    icon: BarChart3, label: "BUSINESS INTELLIGENCE", title: "Find the story inside your numbers.",
    desc: "Turn your business questions and supplied data into actionable insights.",
    fields: [{ key: "business", label: "What business do you run?", placeholder: "e.g. Online clothing store" }, { key: "question", label: "What do you want to understand?", placeholder: "e.g. Sales trends and customer behavior" }, { key: "data", label: "What data do you have?", placeholder: "Paste relevant figures or summaries; file upload comes later" }],
    action: "Analyze business", prompts: ["Sales performance review", "Customer segmentation ideas", "Competitor analysis framework"]
  }
};

function App() {
  const [active, setActive] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [connected, setConnected] = useState([]);
  const [toast, setToast] = useState("");
  const [apiStatus, setApiStatus] = useState("checking");
  const [messages, setMessages] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("abp-chat") || "null");
      return Array.isArray(saved) && saved.length ? saved : [{ role: "model", text: "Hi! I’m your business AI assistant. Tell me what you’re working on, and I’ll help you plan, create and analyze." }];
    } catch {
      return [{ role: "model", text: "Hi! I’m your business AI assistant. Tell me what you’re working on, and I’ll help you plan, create and analyze." }];
    }
  });

  useEffect(() => {
    localStorage.setItem("abp-chat", JSON.stringify(messages.slice(-40)));
  }, [messages]);

  useEffect(() => {
    checkBackend()
      .then(data => setApiStatus(data.geminiConfigured ? "online" : "missing-key"))
      .catch(() => setApiStatus("offline"));
  }, []);

  const pageTitle = useMemo(() => {
    const all = navGroups.flatMap(group => group.items);
    return all.find(item => item.id === active)?.label || "Overview";
  }, [active]);

  function notify(text) {
    setToast(text);
    window.setTimeout(() => setToast(""), 3000);
  }

  function navigate(id) {
    setActive(id);
    setSidebarOpen(false);
  }

  async function askAI(text) {
    const clean = text.trim();
    if (!clean) return;
    const history = messages.slice(-16).map(message => ({ role: message.role, text: message.text }));
    setMessages(previous => [...previous, { role: "user", text: clean }, { role: "model", text: "Thinking…", pending: true }]);
    setActive("chat");
    try {
      const result = await sendChatMessage(clean, history);
      setMessages(previous => [...previous.filter(message => !message.pending), { role: "model", text: result.reply }]);
    } catch (error) {
      setMessages(previous => [...previous.filter(message => !message.pending), { role: "error", text: error.message }]);
    }
  }

  function newChat() {
    setMessages([{ role: "model", text: "A fresh conversation is ready. What would you like to work on?" }]);
    navigate("chat");
  }

  function toggleConnector(name) {
    setConnected(previous => previous.includes(name) ? previous.filter(item => item !== name) : [...previous, name]);
    notify(`${name}: demo status changed. Real authorization will be added in the connector stage.`);
  }

  return <div className="app-shell">
    <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
      <div className="brand">
        <div className="brand-mark"><Sparkles size={21}/></div>
        <div><strong>AI-Powered</strong><span>BUSINESS WORKSPACE</span></div>
        <button className="icon-button close-sidebar" onClick={() => setSidebarOpen(false)} aria-label="Close menu"><X size={18}/></button>
      </div>
      <button className="workspace-switch"><div className="workspace-avatar">A</div><div className="workspace-copy"><strong>My Workspace</strong><span>Personal workspace</span></div><ChevronDown size={16} className="muted-icon"/></button>
      <button className="new-chat" onClick={newChat}><Plus size={17}/> New conversation <span>⌘ K</span></button>
      <nav className="nav-area">
        {navGroups.map(group => <div className="nav-group" key={group.label}>
          <div className="nav-label">{group.label}</div>
          {group.items.map(item => { const Icon = item.icon; return <button key={item.id} className={`nav-item ${active === item.id ? "active" : ""}`} onClick={() => navigate(item.id)}><Icon size={18}/><span>{item.label}</span>{item.id === "connectors" && <i className="nav-count">4</i>}</button>; })}
        </div>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="upgrade-card"><div className="upgrade-icon"><Zap size={17}/></div><strong>Make more happen</strong><p>Connect your favorite tools and bring your workflow together.</p><button onClick={() => navigate("connectors")}>Explore connectors <ArrowUpRight size={14}/></button></div>
        <button className="nav-item bottom-link" onClick={() => notify("Settings will be added in a later stage.")}><Settings size={18}/>Settings</button>
        <div className="profile-row"><div className="profile-avatar">G</div><div className="profile-copy"><strong>Guest User</strong><span>Personal workspace</span></div><MoreHorizontal size={19} className="muted-icon"/></div>
      </div>
    </aside>
    {sidebarOpen && <button className="mobile-scrim" onClick={() => setSidebarOpen(false)} aria-label="Close navigation"/>}
    <main className="main-area">
      <header className="topbar">
        <div className="topbar-left"><button className="icon-button menu-button" onClick={() => setSidebarOpen(true)} aria-label="Open menu"><Menu size={20}/></button><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14}/><strong>{pageTitle}</strong></div></div>
        <div className="topbar-actions"><div className="search-box"><Search size={16}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search anything..."/><kbd>⌘ K</kbd></div><button className="icon-button notification-button" onClick={() => notify("You're all caught up.")} aria-label="Notifications"><Bell size={18}/><i/></button><div className="top-avatar">G</div></div>
      </header>
      <div className="page-content">
        {active === "dashboard" && <Dashboard navigate={navigate} askAI={askAI} apiStatus={apiStatus}/>}
        {active === "chat" && <Chat messages={messages} askAI={askAI} newChat={newChat}/>}
        {toolConfig[active] && <ToolPage type={active} notify={notify}/>}
        {active === "connectors" && <Connectors connected={connected} toggle={toggleConnector}/>}
      </div>
    </main>
    {toast && <div className="toast"><Check size={16}/>{toast}</div>}
  </div>;
}

function StatusPill({ status }) {
  const labels = { checking: "Checking backend", online: "Gemini connected", "missing-key": "API key needed", offline: "Backend offline" };
  return <span className={`status-pill ${status}`}><i/>{labels[status]}</span>;
}

function Dashboard({ navigate, askAI, apiStatus }) {
  const [quickPrompt, setQuickPrompt] = useState("");
  return <div className="content-wrap">
    <div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-dot"/> YOUR BUSINESS, IN ONE PLACE</div><h1>Good to see you <span className="wave">✦</span></h1><p className="subtitle">What would you like to make happen today?</p></div><StatusPill status={apiStatus}/></div>
    <section className="hero-panel"><div className="hero-orb orb-one"/><div className="hero-orb orb-two"/><div className="hero-copy"><div className="hero-kicker"><Sparkles size={14}/> YOUR AI BUSINESS PARTNER</div><h2>Big ideas start<br/>with a <em>conversation.</em></h2><p>Brainstorm campaigns, shape your brand and uncover business insights — all from one workspace.</p><button className="hero-button" onClick={() => navigate("chat")}>Start a conversation <ArrowUpRight size={16}/></button></div><div className="hero-art"><div className="art-card art-card-back"><div className="art-mini-line"/><div className="art-mini-line short"/><div className="art-bars"><i/><i/><i/><i/><i/></div></div><div className="art-card art-card-front"><div className="art-spark"><Sparkles size={19}/></div><div className="art-chat-line"/><div className="art-chat-line small"/><div className="art-chip">Ideas into action</div></div><div className="floating-star star-a">✳</div><div className="floating-star star-b">✦</div></div></section>
    <div className="section-heading"><div><h2>Explore AI tools</h2><p>Purpose-built assistants for every part of your business.</p></div><button className="text-link" onClick={() => navigate("marketing")}>View all tools <ArrowUpRight size={15}/></button></div>
    <div className="tool-grid">{toolCards.map(tool => { const Icon = tool.icon; return <button className="tool-card" key={tool.id} onClick={() => navigate(tool.id)}><div className={`tool-icon ${tool.tint}`}><Icon size={21}/></div><span className="tool-tag">{tool.tag}</span><h3>{tool.title}</h3><p>{tool.desc}</p><span className="card-arrow"><ArrowUpRight size={17}/></span></button>; })}</div>
    <div className="lower-grid">
      <section className="panel quick-panel"><div className="panel-heading"><div><h3>Quick ask</h3><p>Get started with a business task.</p></div><div className="panel-icon"><MessageCircle size={18}/></div></div><div className="quick-input"><input value={quickPrompt} onChange={event => setQuickPrompt(event.target.value)} onKeyDown={event => event.key === "Enter" && askAI(quickPrompt)} placeholder="e.g. Create a launch plan for my new product..."/><button onClick={() => askAI(quickPrompt)} aria-label="Send prompt"><Send size={17}/></button></div><div className="suggestions"><button onClick={() => askAI("Give me 5 marketing ideas for a new business.")}><Lightbulb size={14}/> Marketing ideas</button><button onClick={() => askAI("Help me define my brand identity.")}><WandSparkles size={14}/> Brand identity</button><button onClick={() => askAI("What metrics should I track in my business?")}><TrendingUp size={14}/> Business growth</button></div></section>
      <section className="panel connector-panel"><div className="panel-heading"><div><h3>Bring your apps together</h3><p>Connect the tools you already use.</p></div><div className="panel-icon"><Zap size={18}/></div></div><div className="mini-connectors"><div className="mini-app gmail">M</div><div className="mini-app canva">C</div><div className="mini-app drive"><Cloud size={18}/></div><div className="mini-app sheets"><FileSpreadsheet size={18}/></div><span>+ more</span></div><button className="connect-link" onClick={() => navigate("connectors")}>Manage connectors <ArrowUpRight size={15}/></button></section>
    </div>
    <div className="disclaimer"><ShieldCheck size={14}/> AI-generated content can be inaccurate. Review important business decisions.</div>
  </div>;
}

function Chat({ messages, askAI, newChat }) {
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(value = prompt) {
    if (!value.trim() || busy) return;
    setBusy(true);
    setPrompt("");
    await askAI(value);
    setBusy(false);
  }

  return <div className="chat-layout">
    <div className="chat-heading"><div className="eyebrow"><span className="eyebrow-dot"/> AI WORKSPACE</div><h1>AI Chat</h1><p className="subtitle">Think through ideas, solve problems and move work forward.</p></div>
    <div className="chat-window">
      <div className="chat-model"><div className="model-avatar"><Sparkles size={17}/></div><div><strong>Business Assistant</strong><span>Powered by Google Gemini</span></div><button className="model-select" onClick={newChat}><Plus size={13}/> New chat</button></div>
      <div className="messages">
        {messages.map((message, index) => <div className={`message ${message.role === "user" ? "user" : message.role === "error" ? "error" : "assistant"}`} key={index}><div className="message-avatar">{message.role === "user" ? "G" : message.role === "error" ? <AlertCircle size={16}/> : <Sparkles size={16}/>}</div><div className="message-body"><span className="message-author">{message.role === "user" ? "You" : message.role === "error" ? "Request error" : "Business Assistant"}</span><p>{message.text}</p></div></div>)}
        {busy && <div className="typing"><LoaderCircle size={15}/> Gemini is preparing a response…</div>}
      </div>
      <div className="chat-composer"><textarea value={prompt} onChange={event => setPrompt(event.target.value)} onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); submit(); } }} placeholder="Message your business assistant..." rows="2"/><div className="composer-bottom"><div className="composer-tools"><button title="File upload will be added later"><Paperclip size={17}/></button><span>Enter to send · Shift + Enter for a new line</span></div><button className="send-button" onClick={() => submit()} disabled={!prompt.trim() || busy}><Send size={16}/></button></div></div>
      <div className="chat-footnote">AI can make mistakes. Review important business decisions and generated content.</div>
    </div>
  </div>;
}

function ToolPage({ type, notify }) {
  const config = toolConfig[type];
  const Icon = config.icon;
  const [values, setValues] = useState({});
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function generate(fields = values) {
    setLoading(true);
    setError("");
    setResult("");
    try {
      const response = await runBusinessTool(type, fields);
      setResult(response.reply);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return <div className="content-wrap tool-page">
    <div className="tool-page-top"><div><div className="eyebrow"><span className="eyebrow-dot"/>{config.label}</div><h1>{config.title}</h1><p className="subtitle">{config.desc}</p></div><div className={`large-tool-icon ${type}`}><Icon size={29}/></div></div>
    <div className="tool-form-layout">
      <section className="panel tool-form-panel"><div className="form-title"><div className="panel-icon"><WandSparkles size={18}/></div><div><h3>Let's get started</h3><p>Share a few details to shape your result.</p></div></div>
        {config.fields.map(field => <label className="field" key={field.key}><span>{field.label}</span><textarea rows="2" value={values[field.key] || ""} onChange={event => setValues(old => ({ ...old, [field.key]: event.target.value }))} placeholder={field.placeholder}/></label>)}
        <button className="primary-button full-button" onClick={() => generate()} disabled={loading}>{loading ? <LoaderCircle className="spin" size={16}/> : <Sparkles size={16}/>}{loading ? "Generating..." : config.action}<ArrowUpRight size={16}/></button>
        <div className="form-note"><ShieldCheck size={14}/> Your details are sent to Gemini through your private backend.</div>
      </section>
      <aside className="panel ideas-panel"><div className="ideas-heading"><div className="panel-icon"><Lightbulb size={18}/></div><div><h3>Try an idea</h3><p>Start with a popular request.</p></div></div>{config.prompts.map((prompt, index) => <button className="idea-row" key={prompt} onClick={() => generate({ request: prompt, ...values })} disabled={loading}><span className="idea-number">0{index+1}</span><span>{prompt}</span><ArrowUpRight size={15}/></button>)}<div className="ideas-tip"><Sparkles size={16}/><p>Tip: Add specific details about your audience, product and goals for more useful AI results.</p></div></aside>
    </div>
    {(error || result) && <section className={`panel result-panel ${error ? "result-error" : ""}`}><div className="result-header"><div><h3>{error ? "Something needs attention" : "Your AI-generated result"}</h3><p>{error ? "Check your setup and try again." : "Generated by Gemini. Review before using."}</p></div><button className="secondary-button" onClick={() => { navigator.clipboard?.writeText(result); notify("Result copied to clipboard."); }} disabled={!result}>Copy result</button></div>{error ? <p className="error-text">{error}</p> : <pre className="result-text">{result}</pre>}</section>}
  </div>;
}

function Connectors({ connected, toggle }) {
  return <div className="content-wrap connectors-page">
    <div className="eyebrow"><span className="eyebrow-dot"/> CONNECT YOUR WORKSPACE</div><h1>All your tools, in sync.</h1><p className="subtitle">Bring the apps you use every day into one business workspace.</p>
    <div className="connector-summary"><div className="summary-icon"><Zap size={19}/></div><div><strong>{connected.length} demo connections selected</strong><span>These switches do not authorize or access external accounts.</span></div><div className="summary-progress"><i style={{ width: `${connected.length / 4 * 100}%` }}/></div></div>
    <div className="section-heading connector-section-heading"><div><h2>Available integrations</h2><p>Official OAuth/API integration will be implemented in a later stage.</p></div><span className="available-label">4 integrations</span></div>
    <div className="connector-grid">{connectorItems.map(item => { const Icon = item.icon; const isConnected = connected.includes(item.name); return <div className="connector-card" key={item.name}><div className={`connector-logo ${item.color}`}><Icon size={23}/></div><div className="connector-info"><h3>{item.name}</h3><p>{item.detail}</p></div><div className="connector-card-bottom"><span className={`connection-status ${isConnected ? "is-connected" : ""}`}><i/>{isConnected ? "Demo selected" : "Not connected"}</span><button className={isConnected ? "secondary-button" : "connect-button"} onClick={() => toggle(item.name)}>{isConnected ? "Remove" : "Explore"}{!isConnected && <ArrowUpRight size={14}/>}</button></div></div>; })}</div>
    <div className="security-note"><div className="security-icon"><ShieldCheck size={20}/></div><div><strong>Your data, your control.</strong><p>Real integrations will use each provider's official authorization flow. Never enter your Google password into this app or store API secrets in browser code.</p></div></div>
  </div>;
}

export default App;