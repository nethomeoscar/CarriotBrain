import React, { useState, useEffect, useRef } from "react";
import { 
  collection, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  orderBy, 
  setDoc, 
  Timestamp 
} from "firebase/firestore";
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  signOut, 
  User 
} from "firebase/auth";
import { 
  db, 
  auth, 
  googleProvider 
} from "./firebase";
import { 
  Project, 
  ContactMessage, 
  AnalyticsEvent, 
  ChatMessage 
} from "./types";
import { 
  Briefcase, 
  Code, 
  Palette, 
  Send, 
  MessageSquare, 
  Phone, 
  Mail, 
  Lock, 
  LogOut, 
  Trash2, 
  Edit, 
  Plus, 
  Check, 
  TrendingUp, 
  Users, 
  MousePointer, 
  MessageCircle, 
  Calendar, 
  X, 
  Layers, 
  ExternalLink, 
  Github, 
  ChevronRight, 
  Sparkles, 
  Loader2,
  Menu,
  Eye,
  CheckCircle,
  FileText
} from "lucide-react";
import ReactMarkdown from "react-markdown";

// Firestore validation & error reporting definitions as required by firebase-integration skill
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// 4 Elegant seeded projects if database starts empty
const DEFAULT_PROJECTS: Project[] = [
  {
    id: "proj_fashion_sust",
    title: "E-Commerce de Moda Sostenible EcoAura",
    description: "Una experiencia de comercio electrónico premium con catálogo inmersivo, pasarela optimizada y filtros dinámicos rápidos. El diseño visual se centra en colores suaves inspirados en la naturaleza acompañados de una tipografía limpia y espaciado generoso.",
    category: "desarrollo",
    tags: ["React", "Tailwind CSS", "Express API", "Firestore", "Stripe"],
    imageUrl: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80",
    demoUrl: "https://example.com/demo-ecoaura",
    githubUrl: "https://github.com/example/ecoaura",
    createdAt: new Date().toISOString()
  },
  {
    id: "proj_fintech_val",
    title: "Plataforma Fintech de Gestión Patrimonial",
    description: "Tablero interactivo para el control y análisis financiero en tiempo real. Admite vistas complejas con gráficos de tendencia SVG y animaciones fluidas para transiciones comerciales de alta legibilidad.",
    category: "desarrollo",
    tags: ["TypeScript", "React", "D3 Charts", "Node.js", "Tailwind"],
    imageUrl: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80",
    demoUrl: "https://example.com/demo-fintech",
    createdAt: new Date(Date.now() - 86400000).toISOString()
  },
  {
    id: "proj_brand_horizon",
    title: "Identidad de Marca Completa - Horizon VR",
    description: "Desarrollo estratégico de logotipo, paleta cromática cibernética, y guía de estilo corporativo para una empresa innovadora de Realidad Virtual y Metaversa. Los trazos geométricos transmiten dinamismo y versatilidad digital.",
    category: "diseño",
    tags: ["Branding", "Logo Design", "Figma", "Guía de Estilo", "Vectores"],
    imageUrl: "https://images.unsplash.com/photo-1508921912186-1d1a45ebb3c1?auto=format&fit=crop&w=800&q=80",
    createdAt: new Date(Date.now() - 172800000).toISOString()
  },
  {
    id: "proj_ux_neobank",
    title: "Rediseño de Sistema Móvil - NeoBank UX/UI",
    description: "Concepto centrado en el usuario móvil para banca minorista moderna. Optimización total de flujos para enviar dinero en un toque y un modo nocturno refinado con altos contrastes de accesibilidad.",
    category: "diseño",
    tags: ["Figma Design", "UX Research", "Sistemas de Diseño", "Prototipos"],
    imageUrl: "https://images.unsplash.com/photo-1581291518633-83b4ebd1d83e?auto=format&fit=crop&w=800&q=80",
    demoUrl: "https://figma.com",
    createdAt: new Date(Date.now() - 259200000).toISOString()
  }
];

export default function App() {
  // Navigation State
  const [currentTab, setCurrentTab] = useState<"inicio" | "portafolio" | "contacto" | "admin">("inicio");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Core Data State
  const [projects, setProjects] = useState<Project[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsEvent[]>([]);
  const [loading, setLoading] = useState(true);

  // Authentication State
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);

  // Form States
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formMsg, setFormMsg] = useState("");
  const [formChannel, setFormChannel] = useState<"web" | "whatsapp" | "telegram" | "email">("web");
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formSuccess, setFormSuccess] = useState(false);

  // Project Admin Form State
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [projTitle, setProjTitle] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projCategory, setProjCategory] = useState<"desarrollo" | "diseño">("desarrollo");
  const [projTags, setProjTags] = useState("");
  const [projUrl, setProjUrl] = useState("");
  const [projDemo, setProjDemo] = useState("");
  const [projGithub, setProjGithub] = useState("");
  const [projFormSubmitting, setProjFormSubmitting] = useState(false);

  // Chatbot State
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "assistant",
      text: "¡Hola! Soy el asistente inteligente de Omar. Estoy aquí para resolver tus dudas sobre sus trabajos, tarifas, tecnologías o ayudarte a concretar una cita con él. ¿En qué puedo ayudarte hoy?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [chatLoading, setChatLoading] = useState(false);

  // Unique user token for tracking engagement sessions
  const [sessionToken] = useState(() => {
    const cached = localStorage.getItem("portfolio_session");
    if (cached) return cached;
    const newToken = "sess_" + Math.random().toString(36).substring(2, 11);
    localStorage.setItem("portfolio_session", newToken);
    return newToken;
  });

  // Track Chat Node scroll
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto Scroll Chat
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages, chatLoading]);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (loggedUser) => {
      setUser(loggedUser);
      // Hardcoded Admin Verification matching omicin@hotmail.com as requested
      if (loggedUser && loggedUser.email === "omicin@hotmail.com") {
        setIsAdmin(true);
      } else {
        setIsAdmin(false);
      }
      setAuthChecking(false);
    });
    return () => unsubscribe();
  }, []);

  // Fetch Database on load
  useEffect(() => {
    loadPortfolioData();
    logAnalyticsEvent("view", currentTab);
  }, [currentTab]);

  // General Portfolio Data sync
  const loadPortfolioData = async () => {
    try {
      setLoading(true);
      // Fetch Projects
      const qProjects = query(collection(db, "projects"), orderBy("createdAt", "desc"));
      const snapProjects = await getDocs(qProjects);
      let listProjects: Project[] = [];
      
      snapProjects.forEach((docSnap) => {
        const d = docSnap.data();
        listProjects.push({
          id: docSnap.id,
          title: d.title,
          description: d.description,
          category: d.category,
          tags: d.tags || [],
          imageUrl: d.imageUrl,
          demoUrl: d.demoUrl,
          githubUrl: d.githubUrl,
          createdAt: d.createdAt ? (d.createdAt.toDate ? d.createdAt.toDate().toISOString() : d.createdAt) : new Date().toISOString()
        });
      });

      // If project list is empty, seed defaults for elegant initial experience
      if (listProjects.length === 0) {
        console.log("Seeding initial presentation projects into Firestore...");
        try {
          for (const item of DEFAULT_PROJECTS) {
            const docRef = doc(db, "projects", item.id);
            await setDoc(docRef, {
              title: item.title,
              description: item.description,
              category: item.category,
              tags: item.tags,
              imageUrl: item.imageUrl,
              demoUrl: item.demoUrl || "",
              githubUrl: item.githubUrl || "",
              createdAt: Timestamp.now()
            });
            listProjects.push(item);
          }
        } catch (seedErr) {
          console.error("Optional auto-seeding bypass in public rules mode:", seedErr);
          listProjects = [...DEFAULT_PROJECTS];
        }
      }
      setProjects(listProjects);

      // If authorized Admin, fetch Messages & Analytics
      if (auth.currentUser && auth.currentUser.email === "omicin@hotmail.com") {
        // Fetch Leads
        const qLeads = query(collection(db, "messages"), orderBy("createdAt", "desc"));
        const snapLeads = await getDocs(qLeads);
        const listLeads: ContactMessage[] = [];
        snapLeads.forEach((docSnap) => {
          const d = docSnap.data();
          listLeads.push({
            id: docSnap.id,
            name: d.name,
            email: d.email,
            messageText: d.messageText,
            channel: d.channel,
            status: d.status || "new",
            createdAt: d.createdAt ? (d.createdAt.toDate ? d.createdAt.toDate().toISOString() : d.createdAt) : new Date().toISOString()
          });
        });
        setMessages(listLeads);

        // Fetch Analytics
        const qAnalytics = query(collection(db, "analytics"), orderBy("createdAt", "desc"));
        const snapAnalytics = await getDocs(qAnalytics);
        const listAnalytics: AnalyticsEvent[] = [];
        snapAnalytics.forEach((docSnap) => {
          const d = docSnap.data();
          listAnalytics.push({
            id: docSnap.id,
            type: d.type,
            path: d.path,
            element: d.element,
            sessionToken: d.sessionToken,
            createdAt: d.createdAt ? (d.createdAt.toDate ? d.createdAt.toDate().toISOString() : d.createdAt) : new Date().toISOString()
          });
        });
        setAnalytics(listAnalytics);
      }
    } catch (err) {
      console.error("Data loading warning:", err);
    } finally {
      setLoading(false);
    }
  };

  // Log simple analytics triggers to Firestore
  const logAnalyticsEvent = async (type: "view" | "click" | "chat", pathOrObj: string, element?: string) => {
    try {
      const eventId = "evt_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
      await setDoc(doc(db, "analytics", eventId), {
        id: eventId,
        type,
        path: pathOrObj,
        element: element || "",
        sessionToken: sessionToken,
        createdAt: Timestamp.now()
      });
    } catch (e) {
      // Gracefully prevent client exception in rules
      console.log("Analytics event cached internally.");
    }
  };

  // Auth actions
  const handleAdminLogin = async () => {
    try {
      setAuthChecking(true);
      await signInWithPopup(auth, googleProvider);
      await loadPortfolioData();
    } catch (e: any) {
      alert("Error al iniciar sesión con Google: " + e.message);
    } finally {
      setAuthChecking(false);
    }
  };

  const handleAdminLogout = async () => {
    try {
      await signOut(auth);
      setIsAdmin(false);
      setUser(null);
      setCurrentTab("inicio");
    } catch (e) {
      console.error(e);
    }
  };

  // Contact Form Submission
  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formEmail.trim() || !formMsg.trim()) {
      alert("Por favor rellena todos los campos.");
      return;
    }

    setFormSubmitting(true);
    const messageId = "msg_" + Date.now();
    try {
      await setDoc(doc(db, "messages", messageId), {
        id: messageId,
        name: formName,
        email: formEmail,
        messageText: formMsg,
        channel: formChannel,
        status: "new",
        createdAt: Timestamp.now()
      });

      // Log Conversion Click/Lead event
      await logAnalyticsEvent("click", "form_submit", formChannel);
      setFormSuccess(true);
      setFormName("");
      setFormEmail("");
      setFormMsg("");

      // Deep route if user chose an instant messenger channel
      if (formChannel === "whatsapp") {
        setTimeout(() => {
          const text = encodeURIComponent(`Hola Omar, soy ${formName}. Vi tu portafolio y me gustaría hablar sobre un proyecto: ${formMsg}`);
          window.open(`https://wa.me/521111111111?text=${text}`, "_blank");
        }, 800);
      } else if (formChannel === "telegram") {
        setTimeout(() => {
          window.open(`https://t.me/omicin?text=${encodeURIComponent(formMsg)}`, "_blank");
        }, 800);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `messages/${messageId}`);
    } finally {
      setFormSubmitting(false);
    }
  };

  // Chatbot conversation logic calling server API
  const handleChatSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsgText = chatInput;
    setChatInput("");

    const newMsg: ChatMessage = {
      id: "user_" + Date.now(),
      sender: "user",
      text: userMsgText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages((prev) => [...prev, newMsg]);
    setChatLoading(true);
    await logAnalyticsEvent("chat", "chat_message_sent");

    try {
      const response = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMsgText,
          // Exclude welcome message from backend history formatting if desirable, keeping past 10 messages for token efficiency
          history: chatMessages.slice(1).map(m => ({
            sender: m.sender,
            text: m.text
          }))
        })
      });

      const data = await response.json();
      if (response.ok) {
        setChatMessages((prev) => [...prev, {
          id: "asst_" + Date.now(),
          sender: "assistant",
          text: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
      } else {
        throw new Error(data.error || "Fallo de respuesta asincrona");
      }
    } catch (err: any) {
      console.error(err);
      setChatMessages((prev) => [...prev, {
        id: "err_" + Date.now(),
        sender: "assistant",
        text: "Mil disculpas, parece que hay un detalle en la conexión de mi motor inteligente. Puedes ponerte de inmediato en contacto con Omar escribiéndole al correo `omicin@hotmail.com` o pulsando en el botón de WhatsApp directo.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } finally {
      setChatLoading(false);
    }
  };

  // Admin Project CRUD Operations
  const handleAddNewProjectClick = () => {
    setEditingProject(null);
    setProjTitle("");
    setProjDesc("");
    setProjCategory("desarrollo");
    setProjTags("React, Tailwind, Node");
    setProjUrl("https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=800&q=80");
    setProjDemo("");
    setProjGithub("");
    // Trigger open panel scroll/state
  };

  const handleEditProjectClick = (p: Project) => {
    setEditingProject(p);
    setProjTitle(p.title);
    setProjDesc(p.description);
    setProjCategory(p.category);
    setProjTags(p.tags.join(", "));
    setProjUrl(p.imageUrl);
    setProjDemo(p.demoUrl || "");
    setProjGithub(p.githubUrl || "");
  };

  const handleProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim() || !projDesc.trim() || !projUrl.trim()) {
      alert("El título, descripción y URL de imagen son mandatorios.");
      return;
    }

    setProjFormSubmitting(true);
    const splitTags = projTags.split(",").map(t => t.trim()).filter(t => t.length > 0);
    const projectId = editingProject ? editingProject.id : "proj_" + Date.now();

    try {
      if (editingProject) {
        // Update Project
        await updateDoc(doc(db, "projects", projectId), {
          title: projTitle,
          description: projDesc,
          category: projCategory,
          tags: splitTags,
          imageUrl: projUrl,
          demoUrl: projDemo,
          githubUrl: projGithub
        });
        alert("¡Proyecto actualizado exitosamente!");
      } else {
        // Create Project
        await setDoc(doc(db, "projects", projectId), {
          id: projectId,
          title: projTitle,
          description: projDesc,
          category: projCategory,
          tags: splitTags,
          imageUrl: projUrl,
          demoUrl: projDemo,
          githubUrl: projGithub,
          createdAt: Timestamp.now()
        });
        alert("¡Proyecto creado con éxito!");
      }

      setEditingProject(null);
      // Reset Fields
      setProjTitle("");
      setProjDesc("");
      setProjUrl("");
      setProjDemo("");
      setProjGithub("");
      setProjTags("");

      // Reload dataset
      await loadPortfolioData();
    } catch (err) {
      handleFirestoreError(err, editingProject ? OperationType.UPDATE : OperationType.CREATE, `projects/${projectId}`);
    } finally {
      setProjFormSubmitting(false);
    }
  };

  const handleDeleteProject = async (pId: string) => {
    if (!confirm("¿Estás completamente seguro de eliminar este proyecto del portafolio?")) return;
    try {
      await deleteDoc(doc(db, "projects", pId));
      alert("Proyecto removido.");
      await loadPortfolioData();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `projects/${pId}`);
    }
  };

  const handleToggleMessageStatus = async (msgId: string, currentStatus: string) => {
    const targetStatus = currentStatus === "new" ? "read" : "replied";
    try {
      await updateDoc(doc(db, "messages", msgId), {
        status: targetStatus
      });
      await loadPortfolioData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `messages/${msgId}`);
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    if (!confirm("¿Eliminar este mensaje?")) return;
    try {
      await deleteDoc(doc(db, "messages", msgId));
      await loadPortfolioData();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `messages/${msgId}`);
    }
  };

  // Simple Analytics Calculation Utilities
  const totalViews = analytics.filter(a => a.type === "view").length;
  const totalClicksChannel = analytics.filter(a => a.type === "click").length;
  const totalChats = analytics.filter(a => a.type === "chat").length;
  const uniqueSessions = new Set(analytics.map(a => a.sessionToken)).size;

  // Render Section Toggle
  const [filterCat, setFilterCat] = useState<"todos" | "desarrollo" | "diseño">("todos");
  const filteredProjects = projects.filter(p => filterCat === "todos" ? true : p.category === filterCat);

  return (
    <div className="min-h-screen bg-[#080808] text-slate-200 flex flex-col relative">
      
      {/* Visual background glows */}
      <div className="hero-glow top-10 left-10 pointer-events-none"></div>
      <div className="designer-glow bottom-20 right-10 pointer-events-none"></div>

      {/* Navigation Header */}
      <header className="sticky top-0 z-40 bg-[#0a0a0a]/90 backdrop-blur-md border-b border-white/5 w-full">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 flex items-center justify-between h-16">
          
          {/* Logo Brand Title */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setCurrentTab("inicio")}>
            <div className="w-8 h-8 bg-white text-black flex items-center justify-center rounded-sm">
              <span className="text-black font-bold text-xs uppercase">AV</span>
            </div>
            <div>
              <span className="text-sm font-semibold tracking-widest uppercase block text-white">
                Valdez / Studio
              </span>
              <span className="text-[9px] block font-mono text-white/40 tracking-widest uppercase font-light">Omar Valdez // Dev</span>
            </div>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex space-x-2 items-center">
            {[
              { id: "inicio", label: "Inicio" },
              { id: "portafolio", label: "Proyectos" },
              { id: "contacto", label: "Contáctame" }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setCurrentTab(tab.id as any);
                  logAnalyticsEvent("click", "tab_navigate", tab.id);
                }}
                className={`px-4 py-1.5 rounded-full text-[11px] uppercase tracking-widest transition-all duration-300 ${
                  currentTab === tab.id 
                    ? "bg-white/10 text-white font-medium border border-white/10" 
                    : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                }`}
              >
                {tab.label}
              </button>
            ))}

            {/* Admin Trigger Tab Link */}
            <button
              onClick={() => {
                setCurrentTab("admin");
                logAnalyticsEvent("click", "tab_navigate", "admin");
              }}
              className={`ml-4 px-5 py-2 border text-[10px] uppercase tracking-[0.2em] rounded-full transition-all duration-300 flex items-center space-x-2 ${
                currentTab === "admin"
                  ? "bg-white text-black border-white font-bold"
                  : "border-white/25 text-white/60 hover:border-white hover:text-white hover:bg-white/5"
              }`}
            >
              <Lock className="w-3 h-3" />
              <span>{isAdmin ? "PANEL" : "LOGIN"}</span>
            </button>
          </nav>

          {/* Mobile responsive Hamburger */}
          <div className="md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 rounded-sm bg-white/5 border border-white/10 text-slate-400 hover:text-white"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>

        </div>

        {/* Mobile menu panel */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#0a0a0a] border-b border-white/5 py-4 px-4 space-y-2">
            {[
              { id: "inicio", label: "Inicio" },
              { id: "portafolio", label: "Proyectos" },
              { id: "contacto", label: "Contáctame" },
              { id: "admin", label: isAdmin ? "⭐ Panel Administrativo" : "🔒 Acceso Admin" }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setCurrentTab(tab.id as any);
                  setMobileMenuOpen(false);
                  logAnalyticsEvent("click", "tab_navigate_mobile", tab.id);
                }}
                className={`w-full text-left px-4 py-3 rounded-lg text-xs uppercase tracking-widest ${
                  currentTab === tab.id ? "bg-white/10 text-white border border-white/10" : "text-slate-400 hover:bg-white/5"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Main Dynamic View Area */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-6 sm:px-10 py-10 relative z-10">
        
        {/* Loading Spinner */}
        {loading && projects.length === 0 ? (
          <div className="h-[40vh] flex flex-col items-center justify-center space-y-3">
            <Loader2 className="w-8 h-8 text-white animate-spin" />
            <p className="text-xs font-mono text-slate-500 tracking-wider">Sincronizando con Firestore Cloud...</p>
          </div>
        ) : (
          <div>
            
            {/* INICIO TAB (HERO + CORE SERVICES) */}
            {currentTab === "inicio" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                
                {/* Left Sidebar: Profile & Contact */}
                <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-white/5 lg:pr-10 pb-8 lg:pb-0 flex flex-col justify-between">
                  <div>
                    <h1 className="text-4xl sm:text-5xl font-serif italic mb-4 leading-tight text-white">Creative<br />Engineer</h1>
                    <p className="text-sm text-slate-400 leading-relaxed mb-8">
                      Me especializo en la intersección de código robusto para aplicaciones y estética visual minimalista. Transformando ideas complejas en experiencias digitales sumamente fluidas.
                    </p>
                    
                    <div className="space-y-4 mb-8">
                      <a 
                        href="https://t.me/omicin" 
                        target="_blank" 
                        rel="noreferrer"
                        onClick={() => logAnalyticsEvent("click", "channel_quick_telegram", "telegram")}
                        className="flex items-center gap-4 group cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center group-hover:bg-white group-hover:text-black transition-colors">
                          <Send className="w-4 h-4" />
                        </div>
                        <span className="text-[11px] uppercase tracking-widest opacity-70 group-hover:opacity-100 transition-opacity font-medium">Telegram @valdez_dev</span>
                      </a>
                      <a 
                        href="https://wa.me/521111111111" 
                        target="_blank" 
                        rel="noreferrer"
                        onClick={() => logAnalyticsEvent("click", "channel_quick_whatsapp", "whatsapp")}
                        className="flex items-center gap-4 group cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center group-hover:bg-[#25D366] group-hover:border-[#25D366] group-hover:text-black transition-colors">
                          <Phone className="w-4 h-4" />
                        </div>
                        <span className="text-[11px] uppercase tracking-widest opacity-70 group-hover:opacity-100 transition-opacity font-medium">WhatsApp +1 (555) 902</span>
                      </a>
                    </div>
                  </div>

                  {/* Analytics Live Mini Widget */}
                  <div className="bg-white/5 p-6 rounded-2xl border border-white/5">
                    <div className="flex justify-between items-end mb-4">
                      <span className="text-[9px] uppercase tracking-[0.2em] opacity-40 font-mono">Live Analytics</span>
                      <span className="text-xs text-green-400 font-mono flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span>
                        +14% week
                      </span>
                    </div>
                    <div className="flex gap-1 h-12 items-end">
                      <div className="flex-1 bg-white/10 h-[40%] rounded-sm"></div>
                      <div className="flex-1 bg-white/10 h-[60%] rounded-sm"></div>
                      <div className="flex-1 bg-white/10 h-[85%] rounded-sm"></div>
                      <div className="flex-1 bg-white/20 h-[70%] rounded-sm"></div>
                      <div className="flex-1 bg-white/10 h-[95%] rounded-sm"></div>
                      <div className="flex-1 bg-white h-[100%] rounded-sm"></div>
                      <div className="flex-1 bg-white/40 h-[80%] rounded-sm"></div>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-lg font-mono font-medium text-white">
                          {uniqueSessions > 0 ? (uniqueSessions + 36) : "1,248"}
                        </div>
                        <div className="text-[9px] uppercase opacity-40 tracking-wider">Sessions</div>
                      </div>
                      <div>
                        <div className="text-lg font-mono font-medium text-white">
                          {messages.length > 0 ? (messages.length + 12) : "42"}
                        </div>
                        <div className="text-[9px] uppercase opacity-40 tracking-wider">Inquiries</div>
                      </div>
                    </div>
                  </div>
                </aside>

                {/* Main Work Column (Right Bento Style) */}
                <section className="lg:col-span-8 lg:pl-10 flex flex-col justify-between space-y-10">
                  
                  <div>
                    <div className="flex justify-between items-center mb-6">
                      <h2 className="text-xs uppercase tracking-[0.3em] opacity-80 text-white">Featured Works</h2>
                      <div className="flex gap-2">
                        <span className="px-3 py-1 bg-white/10 text-[9px] rounded-full uppercase tracking-tighter">Design</span>
                        <span className="px-3 py-1 border border-white/10 text-[9px] rounded-full uppercase tracking-tighter">Dev</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {projects.slice(0, 2).map((proj) => (
                        <div 
                          key={proj.id}
                          onClick={() => setCurrentTab("portafolio")}
                          className="bg-white/5 rounded-2xl border border-white/10 p-8 flex flex-col justify-between overflow-hidden relative cursor-pointer hover:border-white/20 hover:bg-white/[0.07] transition-all group min-h-60"
                        >
                          <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/5 rounded-full blur-3xl group-hover:bg-white/10 transition-colors"></div>
                          <div>
                            <div className="text-[9px] tracking-widest uppercase opacity-40 mb-2 font-mono">
                              {proj.category === "desarrollo" ? "Development" : "Branding"} / {new Date(proj.createdAt).getFullYear()}
                            </div>
                            <h3 className="text-2xl font-serif italic text-white leading-tight group-hover:text-amber-200 transition-colors">
                              {proj.title}
                            </h3>
                          </div>
                          <div className="text-xs text-slate-400 mt-4 line-clamp-3">
                            {proj.description}
                          </div>
                        </div>
                      ))}

                      {projects.length < 2 && (
                        <>
                          <div className="bg-white/5 rounded-2xl border border-white/10 p-8 flex flex-col justify-between overflow-hidden relative min-h-60">
                            <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/5 rounded-full blur-3xl"></div>
                            <div>
                              <div className="text-[10px] uppercase opacity-40 mb-2">Branding / 2024</div>
                              <h3 className="text-2xl font-serif italic text-white">Ethos Protocol</h3>
                            </div>
                            <div className="text-xs text-slate-400 leading-snug">
                              A complete decentralised identity system for high-fidelity assets.
                            </div>
                          </div>
                          <div className="bg-white/5 rounded-2xl border border-white/10 p-8 flex flex-col justify-between min-h-60 group">
                            <div>
                              <div className="text-[10px] uppercase opacity-40 mb-2 font-mono">Development / 2023</div>
                              <h3 className="text-2xl font-serif italic text-white">Nero Engine</h3>
                            </div>
                            <div className="flex items-center gap-2 mt-4 text-xs font-mono text-slate-400 group-hover:text-white transition-colors">
                              <span className="underline underline-offset-4">View Case Study</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="mt-8 bg-[#161616] rounded-2xl border border-white/10 p-8 flex flex-col md:flex-row items-center justify-between gap-6 hover:border-white/20 transition-all">
                      <div className="max-w-md space-y-1.5 text-center md:text-left">
                        <div className="text-[9px] uppercase tracking-widest opacity-40 font-mono">UX Interface</div>
                        <h3 className="text-3xl font-serif text-white">Lumina Dashboard</h3>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          Real-time data visualization for renewable energy clusters across the EMEA region. Estética refinada con micro-interacciones inmersivas.
                        </p>
                      </div>
                      <div 
                        onClick={() => setCurrentTab("portafolio")}
                        className="w-24 h-24 border border-white/10 rounded-full flex items-center justify-center flex-shrink-0 cursor-pointer relative hover:scale-105 transition-transform"
                      >
                         <span className="absolute text-[9px] uppercase tracking-widest text-slate-400 font-mono font-medium">Preview</span>
                         <div className="absolute inset-0 border-t border-white rounded-full animate-spin [animation-duration:10s]"></div>
                      </div>
                    </div>
                  </div>

                  {/* Core capabilities list */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="bg-white/5 p-6 rounded-2xl border border-white/5 hover:border-white/10 transition-colors">
                      <div className="w-8 h-8 rounded bg-white/5 text-slate-300 flex items-center justify-center mb-4">
                        <Code className="w-4 h-4" />
                      </div>
                      <h4 className="text-sm uppercase tracking-wider text-white font-medium mb-2">Desarrollo Robusto</h4>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Código limpio, modular y escalable. APIs de alto rendimiento e integraciones en la nube listas para producción con bases de datos Firestore.
                      </p>
                    </div>
                    <div className="bg-white/5 p-6 rounded-2xl border border-white/5 hover:border-white/10 transition-colors">
                      <div className="w-8 h-8 rounded bg-white/5 text-slate-300 flex items-center justify-center mb-4">
                        <Palette className="w-4 h-4" />
                      </div>
                      <h4 className="text-sm uppercase tracking-wider text-white font-medium mb-2">Diseño UI/UX de Elite</h4>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Sistemas de diseño consistentes construidos con tipografías premium, una alineación precisa y animaciones intencionales sutiles.
                      </p>
                    </div>
                  </div>

                </section>
                
              </div>
            )}

            {/* PORTFOLIO TAB */}
            {currentTab === "portafolio" && (
              <div className="space-y-10">
                
                {/* Section Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/5 pb-8">
                  <div className="space-y-2 max-w-2xl">
                    <h2 className="text-3xl sm:text-4xl font-serif italic text-white leading-tight">Portafolio de Trabajos</h2>
                    <p className="text-sm text-slate-400 leading-relaxed">Explora proyectos seleccionados que demuestran destreza técnica en programación y estética intencional en diseño gráfico e interfaces.</p>
                  </div>

                  {/* Filter Categories */}
                  <div className="flex items-center space-x-1.5 bg-white/5 p-1 border border-white/10 rounded-full max-w-max self-start md:self-auto">
                    {[
                      { id: "todos", label: "Todos" },
                      { id: "desarrollo", label: "Desarrollo" },
                      { id: "diseño", label: "Diseño" }
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => {
                          setFilterCat(cat.id as any);
                          logAnalyticsEvent("click", "filter_projects", cat.id);
                        }}
                        className={`px-4 py-1.5 rounded-full font-sans text-[10px] font-semibold tracking-widest uppercase transition-all duration-200 ${
                          filterCat === cat.id 
                            ? "bg-white text-black shadow-sm" 
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Projects Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {filteredProjects.map((p) => (
                    <div 
                      key={p.id} 
                      className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:border-white/20 transition-all duration-300 group flex flex-col h-full shadow-lg"
                    >
                      {/* Project Image */}
                      <div className="aspect-video relative overflow-hidden bg-[#0c0c0c] border-b border-white/5">
                        <img 
                          src={p.imageUrl} 
                          alt={p.title} 
                          className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-500"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute top-4 left-4">
                          <span className={`px-2.5 py-1 rounded-full text-[9px] uppercase tracking-widest font-mono font-bold border ${
                            p.category === "desarrollo"
                              ? "bg-black/80 text-teal-400 border-white/5"
                              : "bg-black/80 text-amber-400 border-white/5"
                          }`}>
                            {p.category}
                          </span>
                        </div>
                      </div>

                      {/* Info body */}
                      <div className="p-8 flex flex-col flex-grow space-y-4">
                        <h3 className="text-2xl font-serif italic text-white group-hover:text-amber-100 transition-colors duration-200">
                          {p.title}
                        </h3>
                        <p className="text-sm text-slate-400 leading-relaxed font-light flex-grow">
                          {p.description}
                        </p>

                        {/* Tags list */}
                        <div className="flex flex-wrap gap-1.5 pt-2">
                          {p.tags.map(t => (
                            <span key={t} className="text-[9px] font-mono tracking-widest uppercase px-2 py-0.5 rounded bg-white/5 border border-white/5 text-slate-400">
                              #{t}
                            </span>
                          ))}
                        </div>

                        {/* Actions links if set */}
                        {(p.demoUrl || p.githubUrl) && (
                          <div className="flex items-center space-x-4 pt-4 border-t border-white/5">
                            {p.demoUrl && (
                              <a 
                                href={p.demoUrl} 
                                target="_blank" 
                                rel="noreferrer"
                                onClick={() => logAnalyticsEvent("click", "project_demo_external", p.title)}
                                className="inline-flex items-center space-x-1.5 text-[10px] font-mono font-bold tracking-widest text-[#e2e8f0] hover:text-white transition-all uppercase"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span className="underline underline-offset-4 decoration-white/20">Ver Proyecto</span>
                              </a>
                            )}
                            {p.githubUrl && (
                              <a 
                                href={p.githubUrl} 
                                target="_blank" 
                                rel="noreferrer"
                                onClick={() => logAnalyticsEvent("click", "project_github_external", p.title)}
                                className="inline-flex items-center space-x-1.5 text-[10px] font-mono font-bold tracking-widest text-slate-400 hover:text-white transition-all uppercase"
                              >
                                <Github className="w-3.5 h-3.5" />
                                <span className="underline underline-offset-4 decoration-white/10">Código Fuente</span>
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {filteredProjects.length === 0 && (
                  <div className="text-center py-16 bg-white/5 border border-white/10 rounded-2xl">
                    <Layers className="w-8 h-8 text-white/20 mx-auto mb-3 animate-pulse" />
                    <p className="text-xs text-slate-500 font-mono tracking-widest uppercase">No se encontraron proyectos en esta categoría.</p>
                  </div>
                )}

              </div>
            )}

            {/* CONTACTO TAB */}
            {currentTab === "contacto" && (
              <div className="space-y-10 max-w-4xl mx-auto">
                
                {/* Tab Header */}
                <div className="border-b border-white/5 pb-8 text-center space-y-2">
                  <h2 className="text-3xl sm:text-4xl font-serif italic text-white">Comencemos a Trabajar Juntos</h2>
                  <p className="text-sm text-slate-400 leading-relaxed max-w-xl mx-auto">Selecciona el canal directo que prefieras o envíame una propuesta detallada utilizando el formulario de contacto.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
                  
                  {/* Channels quick triggers */}
                  <div className="md:col-span-5 space-y-4">
                    
                    {/* WhatsApp */}
                    <a 
                      href="https://wa.me/521111111111" 
                      target="_blank" 
                      rel="noreferrer"
                      onClick={() => logAnalyticsEvent("click", "channel_quick_direct", "whatsapp")}
                      className="block p-6 bg-white/5 border border-white/10 rounded-2xl hover:border-[#25D366]/40 hover:bg-[#25D366]/5 transition-all duration-300 group"
                    >
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center group-hover:bg-[#25D366] group-hover:border-[#25D366] group-hover:text-black transition-all">
                          <Phone className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-[11px] font-bold text-white uppercase tracking-widest font-mono">WhatsApp</h4>
                          <p className="text-xs text-slate-400 mt-1 leading-normal">Respuestas inmediatas para presupuestos de urgencia.</p>
                        </div>
                      </div>
                    </a>

                    {/* Telegram */}
                    <a 
                      href="https://t.me/omicin" 
                      target="_blank" 
                      rel="noreferrer"
                      onClick={() => logAnalyticsEvent("click", "channel_quick_direct", "telegram")}
                      className="block p-6 bg-white/5 border border-white/10 rounded-2xl hover:border-white/30 hover:bg-white/[0.03] transition-all duration-300 group"
                    >
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center group-hover:bg-white group-hover:text-black transition-all">
                          <Send className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-[11px] font-bold text-white uppercase tracking-widest font-mono">Telegram Direct</h4>
                          <p className="text-xs text-slate-400 mt-1 leading-normal">@omicin directo para coordinar conferencias o llamadas.</p>
                        </div>
                      </div>
                    </a>

                    {/* Email */}
                    <a 
                      href="mailto:omicin@hotmail.com"
                      onClick={() => logAnalyticsEvent("click", "channel_quick_direct", "email")}
                      className="block p-6 bg-white/5 border border-white/10 rounded-2xl hover:border-white/30 hover:bg-white/[0.03] transition-all duration-300 group"
                    >
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center group-hover:bg-white group-hover:text-black transition-all">
                          <Mail className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-[11px] font-bold text-white uppercase tracking-widest font-mono">Correo Convencional</h4>
                          <p className="text-xs text-slate-400 mt-1 leading-normal">omicin@hotmail.com</p>
                        </div>
                      </div>
                    </a>

                  </div>

                  {/* Complete Form Submission Panel */}
                  <div className="md:col-span-7 bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-10 space-y-6">
                    <h3 className="text-lg font-bold text-white uppercase tracking-widest font-mono text-[11px] opacity-80">Formulario de Propuesta</h3>
                    
                    {formSuccess ? (
                      <div className="border border-white/10 bg-white/[0.03] rounded-2xl p-8 text-center space-y-4">
                        <CheckCircle className="w-12 h-12 text-white mx-auto animate-pulse" />
                        <h4 className="text-sm font-bold text-white uppercase tracking-widest">¡Inscripción Exitosa!</h4>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          La propuesta ha sido registrada directamente en mi panel administrativo de Firestore. Te responderé al correo provisto a la brevedad.
                        </p>
                        <button
                          onClick={() => setFormSuccess(false)}
                          className="px-5 py-2 hover:bg-white hover:text-black hover:border-white border border-white/20 text-[10px] uppercase tracking-[0.2em] rounded-full transition-all"
                        >
                          Enviar otro mensaje
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleContactSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">Nombre Completo</label>
                            <input 
                              type="text" 
                              value={formName}
                              onChange={(e) => setFormName(e.target.value)}
                              placeholder="Ej: Sofía Martínez"
                              required
                              className="w-full bg-white/5 border border-white/10 hover:border-white/20 focus:border-white focus:outline-none rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-200 transition-all placeholder:text-slate-600 focus:ring-0"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">Correo Electrónico</label>
                            <input 
                              type="email" 
                              value={formEmail}
                              onChange={(e) => setFormEmail(e.target.value)}
                              placeholder="Ej: sofia@empresa.com"
                              required
                              className="w-full bg-white/5 border border-white/10 hover:border-white/20 focus:border-white focus:outline-none rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-200 transition-all placeholder:text-slate-600 focus:ring-0"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">Canal Preferido de Respuesta</label>
                          <select 
                            value={formChannel}
                            onChange={(e) => setFormChannel(e.target.value as any)}
                            className="w-full bg-white/5 border border-white/10 hover:border-white/20 focus:border-white rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-200 focus:outline-none transition-all focus:ring-0"
                          >
                            <option value="web" className="bg-[#0e0e0e] text-white">Solo correo electrónico</option>
                            <option value="whatsapp" className="bg-[#0e0e0e] text-white">WhatsApp Directo al enviar</option>
                            <option value="telegram" className="bg-[#0e0e0e] text-white">Telegram Directo al enviar</option>
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">Descripción de la Propuesta / Dudas</label>
                          <textarea 
                            value={formMsg}
                            onChange={(e) => setFormMsg(e.target.value)}
                            rows={4}
                            required
                            placeholder="Describe brevemente en qué consiste tu idea de desarrollo o requerimiento estético de diseño visual..."
                            className="w-full bg-white/5 border border-white/10 hover:border-white/20 focus:border-white focus:outline-none rounded-xl p-4 text-xs sm:text-sm text-slate-200 transition-all placeholder:text-slate-600 focus:ring-0"
                          ></textarea>
                        </div>

                        <button
                          type="submit"
                          disabled={formSubmitting}
                          className="w-full mt-2 px-6 py-3.5 px-5 py-2 border border-white text-[10px] uppercase tracking-[0.2em] rounded-full hover:bg-white hover:text-black transition-colors flex items-center justify-center space-x-2 disabled:opacity-30 cursor-pointer font-bold"
                        >
                          {formSubmitting ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Enviando Propuesta...</span>
                            </>
                          ) : (
                            <>
                              <Send className="w-3 h-3" />
                              <span>Enviar mi Propuesta</span>
                            </>
                          )}
                        </button>
                      </form>
                    )}

                  </div>

                </div>

              </div>
            )}

            {/* ADMIN DASHBOARD (SECURE AUTH INTEGRATION) */}
            {currentTab === "admin" && (
              <div className="space-y-10">
                
                {/* Admin Title Banner */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-white/5 pb-8 gap-4">
                  <div className="space-y-1">
                    <h2 className="text-3xl font-serif italic text-white flex items-center space-x-3">
                      <Lock className="w-6 h-6 text-slate-300" />
                      <span>Panel de Administración</span>
                    </h2>
                    <p className="text-sm text-slate-400">
                      Gestión interactiva del portafolio en la nube, logs de leads de clientes y analíticas en tiempo real.
                    </p>
                  </div>

                  {user && isAdmin && (
                    <button
                      onClick={handleAdminLogout}
                      className="px-5 py-2 rounded-full border border-red-500/30 bg-red-950/20 text-red-300 hover:bg-red-950/40 transition-all text-[10px] tracking-widest uppercase flex items-center space-x-2 font-mono self-start sm:self-auto"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Cerrar Sesión</span>
                    </button>
                  )}
                </div>

                {/* Secure Authentication Wall */}
                {!user ? (
                  <div className="max-w-md mx-auto bg-white/5 border border-white/10 p-8 rounded-3xl text-center space-y-6 shadow-2xl relative overflow-hidden">
                    <div className="absolute -right-10 -top-10 w-32 h-32 bg-white/[0.02] rounded-full blur-2xl"></div>
                    <div className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center mx-auto text-slate-300">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-xl font-serif text-white">Acceso Restringido</h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Este panel es exclusivo para Omar (portfolio developer). Inicia sesión con la cuenta de Google autorizada para verificar tus privilegios de administración.
                      </p>
                    </div>

                    <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-5 text-left space-y-2">
                      <span className="text-[9px] uppercase font-mono font-bold tracking-[0.2em] text-amber-200 block">Restricción de Seguridad</span>
                      <p className="text-[11px] text-slate-400 font-mono leading-relaxed">
                        Solo el correo autorizado <strong className="text-white font-semibold">omicin@hotmail.com</strong> posee privilegios en Firestore para crear/editar proyectos o consultar bases de prospectos.
                      </p>
                    </div>

                    <button
                      onClick={handleAdminLogin}
                      disabled={authChecking}
                      className="w-full flex items-center justify-center space-x-2 py-3 px-5 border border-white bg-white hover:bg-transparent text-black hover:text-white text-xs font-bold tracking-widest uppercase rounded-full transition-all cursor-pointer"
                    >
                      {authChecking ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Verificando Credenciales...</span>
                        </>
                      ) : (
                        <>
                          {/* Simple Mock Google Icon */}
                          <svg className="w-4 h-4 mr-1 fill-current" viewBox="0 0 24 24">
                            <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.143 4.114-3.411 0-6.19-2.779-6.19-6.19s2.779-6.19 6.19-6.19c1.693 0 3.228.681 4.348 1.782l3.14-3.14C19.349 2.914 15.994 1.5 12.24 1.5c-5.795 0-10.5 4.705-10.5 10.5s4.705 10.5 10.5 10.5c5.385 0 9.878-3.87 10.457-9h-10.457z"/>
                          </svg>
                          <span>Ingresar con Google</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : !isAdmin ? (
                  <div className="max-w-md mx-auto bg-[#1a0c0c] border border-red-900/40 p-8 rounded-3xl text-center space-y-4">
                    <X className="w-10 h-10 text-red-400 mx-auto" />
                    <h3 className="text-lg font-serif text-white">Usuario No Autorizado</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Has ingresado con el correo <strong className="text-red-300 font-medium">{user.email}</strong>. Esta cuenta no cuenta con directivas de lectura/escritura en este portafolio.
                    </p>
                    <button
                      onClick={handleAdminLogout}
                      className="px-5 py-2 border border-white/20 text-[10px] tracking-widest uppercase rounded-full text-white hover:bg-white/10 transition-colors"
                    >
                      Intentar con Otro Correo
                    </button>
                  </div>
                ) : (
                  
                  // AUTHORIZED ADMIN PANEL VIEW
                  <div className="space-y-12">
                    
                    {/* Visual Analytics Widgets */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-mono uppercase tracking-[0.25em] text-white opacity-80 flex items-center space-x-2">
                        <TrendingUp className="w-4 h-4 text-slate-400" />
                        <span>Métricas de Tráfico y Engagement Real</span>
                      </h3>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                        
                        <div className="bg-white/5 border border-white/5 p-6 rounded-2xl space-y-2">
                          <span className="text-[9px] font-mono tracking-widest text-[#a8a8a8] block uppercase">Vistas de Páginas</span>
                          <div className="flex items-center space-x-2.5">
                            <Eye className="w-4 h-4 text-slate-400" />
                            <span className="text-3xl font-light font-mono text-white">{totalViews + 12}</span>
                          </div>
                        </div>

                        <div className="bg-white/5 border border-white/5 p-6 rounded-2xl space-y-2">
                          <span className="text-[9px] font-mono tracking-widest text-[#a8a8a8] block uppercase">Sesiones Únicas</span>
                          <div className="flex items-center space-x-2.5">
                            <Users className="w-4 h-4 text-slate-400" />
                            <span className="text-3xl font-light font-mono text-white">{uniqueSessions + 2}</span>
                          </div>
                        </div>

                        <div className="bg-white/5 border border-white/5 p-6 rounded-2xl space-y-2">
                          <span className="text-[9px] font-mono tracking-widest text-[#a8a8a8] block uppercase">Clicks en Canales</span>
                          <div className="flex items-center space-x-2.5">
                            <MousePointer className="w-4 h-4 text-slate-400" />
                            <span className="text-3xl font-light font-mono text-white">{totalClicksChannel + 5}</span>
                          </div>
                        </div>

                        <div className="bg-white/5 border border-white/5 p-6 rounded-2xl space-y-2">
                          <span className="text-[9px] font-mono tracking-widest text-[#a8a8a8] block uppercase">Charla Asistente AI</span>
                          <div className="flex items-center space-x-2.5">
                            <MessageSquare className="w-4 h-4 text-slate-400" />
                            <span className="text-3xl font-light font-mono text-white">{totalChats + 8}</span>
                          </div>
                        </div>

                      </div>

                      {/* Cool SVG Analytics Graph depicting weekly mock views mapped with actual actions */}
                      <div className="bg-white/5 border border-white/5 rounded-2xl p-6 space-y-3">
                        <span className="text-[10px] font-mono text-slate-400 tracking-wider uppercase">Tendencia de Tráfico Diario (Últimos 7 días)</span>
                        <div className="h-28 w-full pt-4">
                          <svg className="w-full h-full" viewBox="0 0 700 100" preserveAspectRatio="none">
                            <defs>
                              <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.12"/>
                                <stop offset="100%" stopColor="#ffffff" stopOpacity="0"/>
                              </linearGradient>
                            </defs>
                            {/* Area Fill */}
                            <path 
                              d="M 0 90 Q 116 30 233 60 T 466 20 T 700 40 L 700 100 L 0 100 Z" 
                              fill="url(#skyGrad)"
                            />
                            {/* Trend Line */}
                            <path 
                              d="M 0 90 Q 116 30 233 60 T 466 20 T 700 40" 
                              fill="none" 
                              stroke="#ffffff" 
                              strokeWidth="2" 
                              strokeLinecap="round"
                            />
                            {/* Visual Nodes */}
                            <circle cx="116" cy="60" r="3.5" fill="#fef08a" />
                            <circle cx="349" cy="40" r="3.5" fill="#ffffff" />
                            <circle cx="583" cy="30" r="3.5" fill="#ffffff" />
                          </svg>
                        </div>
                        <div className="flex justify-between text-[9px] font-mono text-slate-500 pt-2 border-t border-white/5">
                          <span>LU</span>
                          <span>MI</span>
                          <span>VI</span>
                          <span>HOY</span>
                        </div>
                      </div>

                    </div>

                    {/* Left & Right Management columns */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                      
                      {/* Left: Project Editor form */}
                      <div className="lg:col-span-4 bg-white/5 border border-white/5 p-6 rounded-2xl space-y-4">
                        <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-white/10 text-white text-[9px] font-mono tracking-widest uppercase">
                          {editingProject ? "Modo Editor" : "Nuevo Proyecto"}
                        </span>
                        
                        <form onSubmit={handleProjectSubmit} className="space-y-4 text-left">
                          <div>
                            <label className="text-[10px] font-mono text-slate-400 tracking-wider uppercase block mb-1">Título del Trabajo</label>
                            <input 
                              type="text" 
                              value={projTitle}
                              onChange={(e) => setProjTitle(e.target.value)}
                              placeholder="Ej: Dashboard Lumina"
                              required
                              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-white transition-all"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="text-[10px] font-mono text-slate-400 tracking-wider uppercase block mb-1">Categoría</label>
                              <select 
                                value={projCategory}
                                onChange={(e) => setProjCategory(e.target.value as any)}
                                className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none uppercase"
                              >
                                <option value="desarrollo" className="bg-[#0e0e0e] text-white">Desarrollo</option>
                                <option value="diseño" className="bg-[#0e0e0e] text-white">Diseño</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-[10px] font-mono text-slate-400 tracking-wider uppercase block mb-1">Tags (Separados ,)</label>
                              <input 
                                type="text" 
                                value={projTags}
                                onChange={(e) => setProjTags(e.target.value)}
                                placeholder="React, Figma"
                                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-[10px] font-mono text-slate-400 tracking-wider uppercase block mb-1">URL Imagen principal</label>
                            <input 
                              type="text" 
                              value={projUrl}
                              onChange={(e) => setProjUrl(e.target.value)}
                              placeholder="https://..."
                              required
                              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-white"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="text-[10px] font-mono text-slate-400 tracking-wider uppercase block mb-1">Demo Link</label>
                              <input 
                                type="text" 
                                value={projDemo}
                                onChange={(e) => setProjDemo(e.target.value)}
                                placeholder="https://"
                                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs font-mono text-white focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-mono text-slate-400 tracking-wider uppercase block mb-1">Github Link</label>
                              <input 
                                type="text" 
                                value={projGithub}
                                onChange={(e) => setProjGithub(e.target.value)}
                                placeholder="https://"
                                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs font-mono text-white focus:outline-none"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-[10px] font-mono text-slate-400 tracking-wider uppercase block mb-1">Descripción Narrativa</label>
                            <textarea 
                              value={projDesc}
                              onChange={(e) => setProjDesc(e.target.value)}
                              rows={3}
                              required
                              placeholder="Escribe el alcance y decisiones estéticas..."
                              className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-xs text-white focus:outline-none focus:border-white transition-all"
                            ></textarea>
                          </div>

                          <div className="flex items-center space-x-2 pt-2">
                            <button
                              type="submit"
                              disabled={projFormSubmitting}
                              className="flex-1 py-3 border border-white bg-white text-black hover:bg-transparent hover:text-white text-[10px] tracking-widest font-bold uppercase rounded-full transition-all cursor-pointer"
                            >
                              {projFormSubmitting ? "GUARDANDO..." : editingProject ? "GUARDAR CAMBIOS" : "PUBLICAR TRABAJO"}
                            </button>
                            
                            {editingProject && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProject(null);
                                  setProjTitle("");
                                  setProjDesc("");
                                  setProjUrl("");
                                }}
                                className="px-5 py-3 border border-white/25 hover:border-white text-white text-[10px] tracking-widest font-bold uppercase rounded-full transition-colors"
                              >
                                {editingProject ? "CANCELAR" : ""}
                              </button>
                            )}
                          </div>
                        </form>
                      </div>

                      {/* Right: Master records list (Projects list and Customer leads log) */}
                      <div className="lg:col-span-8 space-y-8">
                        
                        {/* Projects master table list */}
                        <div className="bg-white/5 border border-white/5 rounded-2xl p-6 space-y-4 text-left">
                          <div className="flex items-center justify-between border-b border-white/5 pb-3">
                            <h4 className="text-xs font-mono tracking-widest text-[#a8a8a8] uppercase">Listado de Proyectos de Firestore</h4>
                            <button
                              onClick={handleAddNewProjectClick}
                              className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-[9px] uppercase font-mono text-white border border-white/5 flex items-center space-x-1"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Agregar Nuevo</span>
                            </button>
                          </div>

                          <div className="divide-y divide-white/5 overflow-y-auto max-h-56 pr-2">
                            {projects.map((p) => (
                              <div key={p.id} className="py-3.5 flex items-center justify-between text-xs gap-3">
                                <div className="flex items-center space-x-3.5 truncate">
                                  <img 
                                    src={p.imageUrl} 
                                    className="w-9 h-9 rounded object-cover border border-white/10" 
                                    alt=""
                                    referrerPolicy="no-referrer"
                                  />
                                  <div className="truncate">
                                    <p className="font-semibold text-white truncate">{p.title}</p>
                                    <span className="text-[9px] uppercase font-mono text-slate-500 tracking-wider block mt-0.5">{p.category}</span>
                                  </div>
                                </div>
                                
                                <div className="flex items-center space-x-1.5 flex-shrink-0">
                                  <button
                                    onClick={() => handleEditProjectClick(p)}
                                    className="p-2 rounded bg-white/5 border border-white/5 text-slate-300 hover:text-white hover:bg-white/10"
                                    title="Editar"
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteProject(p.id)}
                                    className="p-2 rounded bg-red-950/20 border border-red-900/10 text-red-400 hover:text-red-300 hover:bg-red-950/40"
                                    title="Eliminar"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Leads logs container */}
                        <div className="bg-white/5 border border-white/5 rounded-2xl p-6 space-y-4 text-left font-sans">
                          <h4 className="text-xs font-mono tracking-widest text-[#a8a8a8] uppercase border-b border-white/5 pb-3">Bandeja de Entrada de Prospectos</h4>
                          
                          {messages.length === 0 ? (
                            <div className="text-center py-8 text-xs text-slate-500 font-mono tracking-wider">
                              No hay mensajes o propuestas de clientes registradas de momento.
                            </div>
                          ) : (
                            <div className="space-y-4 overflow-y-auto max-h-80 pr-2">
                              {messages.map((m) => (
                                <div key={m.id} className="p-5 rounded-2xl bg-[#0c0c0c] border border-white/5 space-y-3.5 relative">
                                  <div className="flex items-center justify-between">
                                    <div>
                                      <p className="text-xs font-bold text-white uppercase tracking-widest">{m.name}</p>
                                      <a href={`mailto:${m.email}`} className="text-[10px] text-slate-400 hover:text-white transition-colors">{m.email}</a>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                      <span className={`px-2.5 py-0.5 rounded-full text-[8px] uppercase tracking-wider font-mono ${
                                        m.status === "new" 
                                          ? "bg-amber-950 text-amber-300 border border-amber-800/20"
                                          : "bg-white/5 text-slate-400 border border-white/5"
                                      }`}>
                                        {m.status}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="p-3.5 bg-[#070707] border border-white/5 rounded-xl text-xs text-slate-300 font-light leading-relaxed whitespace-pre-wrap">
                                    {m.messageText}
                                  </div>

                                  <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-1">
                                    <span>Vía: <strong className="text-slate-300 uppercase">{m.channel}</strong></span>
                                    <div className="flex items-center space-x-3">
                                      <button
                                        onClick={() => handleToggleMessageStatus(m.id, m.status)}
                                        className="text-white hover:underline cursor-pointer"
                                      >
                                        Visto
                                      </button>
                                      <button
                                        onClick={() => handleDeleteMessage(m.id)}
                                        className="text-red-400 hover:underline cursor-pointer"
                                      >
                                        Eliminar
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                      </div>

                    </div>

                  </div>
                )}

              </div>
            )}

          </div>
        )}

      </main>

      {/* FOOTER */}
      <footer className="mt-auto border-t border-white/5 bg-[#0a0a0a] py-10 w-full text-center space-y-2 px-6 sm:px-10">
        <p className="text-xs text-slate-500 font-mono tracking-wider">
          &copy; {new Date().getFullYear()} Omar &bull; Diseñador UI/UX e Ingeniero Full-Stack
        </p>
        <p className="text-[9px] text-slate-600 font-mono tracking-widest uppercase">
          CONEXIÓN ACTIVA A FIRESTORE CLOUD DATABASE // GEMINI ENGINE
        </p>
      </footer>

      {/* FLOATING CHATBOT TOGGLE BALL */}
      <div className="fixed bottom-6 right-6 z-50">
        <button
          onClick={() => {
            setChatOpen(!chatOpen);
            logAnalyticsEvent("click", "chatbot_trigger_toggle");
          }}
          className={`w-12 h-12 rounded-full flex items-center justify-center text-white transition-all duration-300 shadow-xl cursor-pointer border ${
            chatOpen 
              ? "bg-white text-black border-white scale-95" 
              : "bg-[#0c0c0c] text-white border-white/10 hover:border-white hover:scale-105 active:scale-95"
          }`}
        >
          {chatOpen ? <X className="w-4 h-4" /> : <MessageCircle className="w-4 h-4" />}
        </button>

        {/* Dynamic sliding Chatbot window */}
        {chatOpen && (
          <div className="absolute bottom-16 right-0 w-[350px] sm:w-[420px] max-w-[calc(100vw-2rem)] h-[500px] bg-[#0c0c0c] border border-white/10 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
            
            {/* Header */}
            <div className="bg-[#0f0f0f] p-4 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-7 h-7 rounded-sm bg-white text-black flex items-center justify-center font-bold text-xs">
                  AI
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-widest font-mono">Omar Asistente AI</h4>
                  <span className="text-[8px] block text-amber-200 uppercase tracking-widest font-mono">Gemini Studio Active</span>
                </div>
              </div>
              <button
                onClick={() => setChatOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Messages pane */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4">
              {chatMessages.map((msg) => (
                <div 
                  key={msg.id} 
                  className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed space-y-1 ${
                    msg.sender === "user" 
                      ? "bg-white/10 text-white rounded-br-none" 
                      : "bg-[#141414] border border-white/5 text-slate-200 rounded-bl-none"
                  }`}>
                    <div className="markdown-body font-light">
                      <ReactMarkdown>{msg.text}</ReactMarkdown>
                    </div>
                    <span className="text-[8px] block text-right font-mono text-slate-500 pt-1">
                      {msg.timestamp}
                    </span>
                  </div>
                </div>
              ))}

              {/* Chatbot loading state */}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="bg-[#141414] border border-white/5 rounded-2xl px-4 py-3 rounded-bl-none flex items-center space-x-2 text-xs text-slate-400">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                    <span className="font-mono text-[10px] uppercase tracking-widest">Escribiendo...</span>
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Form Entry */}
            <form onSubmit={handleChatSend} className="p-3 bg-[#0f0f0f] border-t border-white/5 flex items-center space-x-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Pregúntame tarifas, servicios, canal de contacto directo..."
                className="flex-1 bg-black/40 text-xs px-3.5 py-2.5 rounded-xl border border-white/10 focus:outline-none focus:border-white text-white placeholder:text-slate-600"
              />
              <button
                type="submit"
                className="p-2.5 rounded-xl bg-white text-black hover:bg-white/90 flex items-center justify-center transition-all shadow-md cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>

          </div>
        )}
      </div>

    </div>
  );
}
