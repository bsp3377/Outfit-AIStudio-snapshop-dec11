import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import './src/index.css';
import {
   Layers,
   ImageIcon,
   Settings,
   Plus,
   User,
   Loader2,
   ChevronDown,
   Sparkles,
   Layout,
   Download,
   Eye,
   X,
   Trash2,
   Zap,
   Menu,
   Box,
   Image as LucideImage,
   Share2,
   Wand2,
   RefreshCw,
   Check,
   ArrowRight,
   Star,
   Shield,
   CreditCard,
   Camera,
   ShoppingBag,
   Smartphone,
   Cpu,
   ShieldCheck,
   Aperture,
   CloudUpload,
   AlertCircle,
   Copy,
   Image as ImageIconAlt
} from 'lucide-react';
import { GoogleGenAI, Modality } from "@google/genai";
import { supabase } from './src/supabaseClient';
import { uploadBase64Image, insertContent, fetchContent } from './src/supabaseUtils';

// --- Types ---
interface VTOParams {
   garmentBase64s: string[];
   gender: string;
   ethnicity: string;
   customEthnicity?: string;
   ageRange: string;
   lighting: string;
   customLighting?: string;
   pose: string;
   customPose?: string;
   customBackground?: string;
   isContextual: boolean;
   referenceModelBase64?: string | null;
   garmentDescription?: string;
}

interface SocialPostParams {
   garmentBase64s: string[];
   style: string;
   platform: string;
}

interface FlatlayParams {
   garmentBase64s: string[];
   productDetail: string;
   arrangementStyle: string;
   compositionFocus: string;
   surfaceMaterial: string;
   props: string;
   lighting: string;
   description: string;
   isCloneMode: boolean;
   referenceFlatlayBase64?: string | null;
   clonePrompt?: string;
}

// --- Constants ---
const ARRANGEMENT_STYLES = [
   "Knolling (90-degree alignment)",
   "Grid Layout (Strict geometric)",
   "Diagonal Composition",
   "C-Curve Flow",
   "S-Curve Flow",
   "Central Hero Focus",
   "Rule of Thirds Alignment",
   "Negative Space Heavy",
   "Chaotic/Organic Scatter",
   "Corner Anchor Layout",
   "Frame-within-Frame",
   "Circular/Mandala Pattern",
   "Layered/Stacked Depth",
   "Minimalist Isolation",
   "Symmetrical Balance",
   "Asymmetrical Dynamic",
   "Edge-to-Edge Fill",
   "Gradient Color Flow",
   "Lifestyle In-Situ",
   "Retail Shelf Simulation",
   "Floating/Levitating",
   "Exploded View"
];

const FEMALE_POSES = [
   "Standing - Hands on hips",
   "Standing - Cross-legged",
   "Standing - Looking over shoulder",
   "Standing - Relaxed front",
   "Standing - Side profile",
   "Walking - Confident stride",
   "Walking - Turning head",
   "Sitting - Stool elegant",
   "Sitting - Floor crossed legs",
   "Sitting - Chair relaxed",
   "Leaning - Against wall side",
   "Leaning - Against wall back",
   "Arms - Crossed chest",
   "Arms - One hand on neck",
   "Arms - Both hands in hair",
   "Expression - Laughing candid",
   "Expression - Serious editorial",
   "Dynamic - Spinning/Flowing fabric",
   "Detail - Adjusting collar",
   "Detail - Adjusting cuff",
   "Close-up - Hand to face",
   "Leaning - Head back tilted",
   "Fashion - Dramatic arch",
   "Other"
];

const MALE_POSES = [
   "Standing - Hands in pockets",
   "Standing - Legs wide power stance",
   "Standing - Looking away",
   "Standing - Relaxed front",
   "Walking - Casual pace",
   "Sitting - Stool leaning forward",
   "Sitting - Chair intense",
   "Leaning - Shoulder against wall",
   "Leaning - Back against rail",
   "Arms - Crossed chest",
   "Detail - Fixing watch",
   "Detail - Adjusting glasses",
   "Detail - Smoothing lapel",
   "Expression - Determined look",
   "Close-up - Hands on chin",
   "Dynamic - Mid-step transition",
   "Other"
];

const KIDS_POSES = [
   "Standing - Happy front",
   "Sitting - Playing with toys",
   "Walking - Skipping candid",
   "Laughing - Close up",
   "Cuddling - Holding plushie",
   "Twirling - Playful flow",
   "Waving - Friendly gesture",
   "Other"
];

const ETHNICITY_OPTIONS = ['East Asian', 'Caucasian', 'African', 'Latin', 'Other'];
const LIGHTING_OPTIONS = ['Soft Studio', 'Cinematic', 'Outdoor Sun', 'Other'];

const SURFACE_OPTIONS = [
   {
      category: "Studio & Solid",
      options: ["Seamless White Paper", "Matte Black", "Neutral Grey", "Chroma Green", "Soft Pastel Pink", "Deep Navy Blue"]
   },
   {
      category: "Stone & Mineral",
      options: ["Italian Carrara Marble", "Black Marquina Marble", "Raw Concrete", "Polished Concrete", "Travertine", "Terrazzo", "Dark Slate"]
   },
   {
      category: "Wood & Organic",
      options: ["Natural Oak", "Dark Walnut", "Whitewashed Wood", "Distressed Barnwood", "Plywood", "Cork Texture"]
   },
   {
      category: "Textiles & Fabric",
      options: ["Wrinkled Linen", "Smooth Silk", "Velvet", "Canvas", "Burlap", "Faux Fur"]
   },
   {
      category: "Urban & Texture",
      options: ["Brushed Metal", "Rusty Steel", "Mosaic Tile", "Subway Tile", "Asphalt", "Geometric Grid"]
   },
   {
      category: "Custom",
      options: ["Other"]
   }
];

const MODEL_PRESETS = [
   {
      id: 'ath-editorial-f',
      label: 'Athletic Editorial',
      gender: 'Female',
      ageRange: '18-24',
      ethnicity: 'Caucasian',
      pose: 'Standing - Hands on hips',
      icon: '🏃‍♀️'
   },
   {
      id: 'streetwear-pro-m',
      label: 'Streetwear Pro',
      gender: 'Male',
      ageRange: '25-30',
      ethnicity: 'African',
      pose: 'Standing - Hands in pockets',
      icon: '🧢'
   },
   {
      id: 'e-comm-classic-f',
      label: 'E-comm Classic',
      gender: 'Female',
      ageRange: '25-30',
      ethnicity: 'East Asian',
      pose: 'Standing - Relaxed front',
      icon: '👔'
   },
   {
      id: 'playful-kid',
      label: 'Playful Child',
      gender: 'Boy',
      ageRange: 'Child',
      ethnicity: 'Latin',
      pose: 'Standing - Happy front',
      icon: '🎈'
   },
   {
      id: 'mature-casual-m',
      label: 'Mature Casual',
      gender: 'Male',
      ageRange: '30-40',
      ethnicity: 'Caucasian',
      pose: 'Leaning - Shoulder against wall',
      icon: '💼'
   }
];

// --- Helper for Content Parts ---
const parseBase64ToPart = (base64: string) => {
   const match = base64.match(/^data:([^;]+);base64,(.+)$/);
   if (!match) return null;
   return {
      inlineData: {
         mimeType: match[1],
         data: match[2],
      },
   };
};

// --- Image Processing Utility ---
const processFile = async (file: File): Promise<string> => {
   let processingFile = file;

   // Handle HEIC/HEIF Files using global heic2any
   if (file.type === 'image/heic' || file.type === 'image/heif' || file.name.toLowerCase().endsWith('.heic') || file.name.toLowerCase().endsWith('.heif')) {
      if ((window as any).heic2any) {
         try {
            console.log("Detecting HEIC/HEIF file, converting to PNG...");
            const result = await (window as any).heic2any({
               blob: file,
               toType: 'image/png',
               quality: 0.8
            });
            // heic2any can return a single Blob or an array of Blobs
            const blob = Array.isArray(result) ? result[0] : result;
            processingFile = new File([blob], file.name.replace(/\.heic$/i, '.png').replace(/\.heif$/i, '.png'), { type: 'image/png' });
         } catch (e) {
            console.error("HEIC conversion failed:", e);
            // We continue to try native load, but it will likely fail if browser doesn't support HEIC
         }
      } else {
         console.warn("heic2any library not loaded, skipping conversion.");
      }
   }

   return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
         const img = new Image();
         img.onload = () => {
            const canvas = document.createElement('canvas');

            // Resize logic to prevent massive base64 strings (e.g. from 12MP iPhone photos)
            const MAX_DIM = 2048;
            let width = img.width;
            let height = img.height;

            if (width > MAX_DIM || height > MAX_DIM) {
               const ratio = Math.min(MAX_DIM / width, MAX_DIM / height);
               width = Math.round(width * ratio);
               height = Math.round(height * ratio);
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
               ctx.drawImage(img, 0, 0, width, height);
               // Convert to PNG to ensure compatibility with Gemini API and fix unsupported MIME type errors (e.g. AVIF, HEIC)
               resolve(canvas.toDataURL('image/png'));
            } else {
               reject(new Error("Canvas context failed"));
            }
         };
         img.onerror = (e) => {
            console.error("Image load failed", e);
            reject(new Error(`Failed to load image: ${file.name}. Format might be unsupported.`));
         }
         img.src = event.target?.result as string;
      };
      reader.onerror = () => reject(new Error("File read failed"));
      reader.readAsDataURL(processingFile);
   });
};

// --- Service Layer ---
const snapshopService = {
   describeBlueprint: async (base64: string): Promise<string> => {
      const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GOOGLE_GENAI_KEY });
      const imagePart = parseBase64ToPart(base64);
      if (!imagePart) throw new Error("Invalid Blueprint data.");

      const promptText = `VISUAL DNA EXTRACTION: Analyze the provided reference image to extract its stylistic 'DNA'.
    1. Surface: Describe the background material, color, and texture in detail.
    2. Lighting: Describe the light quality(soft / hard), direction, shadows, and overall mood.
    3. Arrangement Logic: Describe the geometric layout or composition pattern(e.g., strict grid, organic scatter, central hero, diagonal flow).
    4. Vibe: Describe the aesthetic style(e.g., minimalist, rustic, industrial, high - fashion).

   CRITICAL: Do not describe the specific garments or props present.Describe the * style * of their arrangement, not the items themselves.The goal is to recreate this exact look with DIFFERENT items.`;

      const response = await ai.models.generateContent({
         model: 'gemini-2.5-flash',
         contents: { parts: [imagePart, { text: promptText }] },
      });
      return response.text || "Professional commercial flatlay stage environment with soft lighting.";
   },

   enhancePrompt: async (inputs: { productDetail: string, arrangement: string, composition: string, surface: string, props: string, lighting: string }) => {
      const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GOOGLE_GENAI_KEY });
      const promptText = `Act as a world - class commercial still - life photographer.Rewrite the following raw inputs into a rich, cohesive, high - end photography prompt.

   Inputs:
- Product Details: ${inputs.productDetail}
- Arrangement Style: ${inputs.arrangement}
- Composition Focus: ${inputs.composition}
- Surface Material: ${inputs.surface}
- Props: ${inputs.props}
- Lighting: ${inputs.lighting}

Task: Create a single, descriptive paragraph(approx 40 - 60 words) that describes the scene, lighting, texture, and mood.Use evocative, professional vocabulary(e.g., "chiaroscuro", "tactile", "diffused").Do not output any preamble, just the prompt description.`;

      const response = await ai.models.generateContent({
         model: 'gemini-2.5-flash',
         contents: promptText,
      });
      return response.text || "";
   },

   generateVTO: async (params: VTOParams) => {
      const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GOOGLE_GENAI_KEY });

      const techMarkers = "8k resolution, ultra-high definition, razor-sharp focus on fabric micro-texture, cinematic global illumination, physically accurate subsurface scattering.";

      const targetModel = params.gender === 'Boy' || params.gender === 'Girl'
         ? `a ${params.gender.toLowerCase()} child model`
         : params.gender === 'Infant'
            ? 'an infant baby model'
            : `a ${params.ageRange} year old ${params.gender.toLowerCase()} model`;

      const ethnicityDesc = params.ethnicity === 'Other' && params.customEthnicity
         ? params.customEthnicity
         : params.ethnicity;

      const poseDescription = params.pose === 'Other' && params.customPose
         ? params.customPose
         : params.pose;

      const backgroundContext = params.isContextual
         ? (params.customBackground ? params.customBackground : 'a modern high-end architectural designer loft')
         : 'a crisp professional studio seamless light-grey paper background';

      const lightingDesc = params.lighting === 'Other' && params.customLighting
         ? params.customLighting
         : params.lighting;

      let promptText = `FASHION PHOTOGRAPHY: ${techMarkers} High - end editorial studio portrait of ${targetModel} of ${ethnicityDesc} descent. `;
      promptText += `Pose details: ${poseDescription}.`;

      if (params.garmentDescription) {
         promptText += ` GARMENT DESCRIPTION: The model is wearing ${params.garmentDescription}. Ensure these details are accurately reflected in the final outfit. `;
      }

      if (params.referenceModelBase64) {
         promptText += " CRITICAL INSTRUCTION: The first image provided is the REFERENCE MODEL. Use this image ONLY to determine the model's physical appearance (face, hair, body shape, skin tone, pose). IGNORE the clothing currently worn by the model in this reference image. The other images provided are the NEW GARMENTS. You must dress the REFERENCE MODEL in the NEW GARMENTS. Do not blend the old clothes with the new ones. Completely replace the original outfit.";
      }

      promptText += ` Lighting environment: ${lightingDesc}. Scene Backdrop: ${backgroundContext}.High - fidelity physical material simulation for textiles.Professional high - end catalog quality integration.Zero artifacts at garment edges.`;

      const parts: any[] = [];
      if (params.referenceModelBase64) {
         const p = parseBase64ToPart(params.referenceModelBase64);
         if (p) parts.push(p);
      }
      params.garmentBase64s.forEach(img => {
         const p = parseBase64ToPart(img);
         if (p) parts.push(p);
      });
      parts.push({ text: promptText });

      try {
         const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts },
            config: { responseModalities: [Modality.IMAGE] },
         });
         const candidate = response.candidates?.[0];
         const resultPart = candidate?.content?.parts?.find(p => p.inlineData);
         if (resultPart?.inlineData) return `data:${resultPart.inlineData.mimeType}; base64, ${resultPart.inlineData.data} `;
         throw new Error('Neural creative engine returned empty candidate.');
      } catch (error: any) {
         console.error('SnapShop VTO Processing Error:', error);
         throw error;
      }
   },

   generateFlatlay: async (params: FlatlayParams) => {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      let promptText = "STILL LIFE PRODUCT PHOTOGRAPHY: Commercial Studio Flatlay. ";

      if (params.isCloneMode && params.referenceFlatlayBase64) {
         promptText += `
      MAJOR TASK: Stylistic Clone & Composition Transfer.
      
      SOURCE DNA(Visual Style to Replicate):
"${params.clonePrompt || 'Professional high-end studio atmosphere'}"
      
      TARGET SUBJECTS(The ONLY items to appear):
"${params.productDetail || 'User-provided fashion garments'}"
      
      EXECUTION INSTRUCTIONS:
1. REPLICATE THE STAGE: Generate the exact background surface, texture, and lighting setup described in the Source DNA.
      2. APPLY THE LOGIC: Arrange the 'Target Subjects' using the same geometric composition pattern (e.g., grid, scatter, circle) found in the Source DNA.
      3. STRICT NEGATIVE CONSTRAINT: The final image must NOT contain any specific objects, props, or clothing items from the original reference source.The reference is ONLY for style transfer.
      4. OUTPUT QUALITY: 8k resolution, sharp focus, physically accurate shadows, photorealistic commercial catalog standard.
      `;
      } else {
         // Use the description if available, otherwise fallback to the individual fields
         if (params.description && params.description.trim().length > 5) {
            promptText += ` ${params.description} `;
         } else {
            promptText += `Subject Context: ${params.productDetail || 'Fashion Items'}. Arrangement Style: ${params.arrangementStyle || 'Professional Layout'}. Composition Focus: ${params.compositionFocus || 'Garment Centered'}. Surface Material: ${params.surfaceMaterial || 'Neutral Studio Background'}.Props: ${params.props || 'Minimalist'}.Lighting: ${params.lighting || 'Soft Studio Lighting'}.`;
         }
         promptText += " High resolution, photorealistic, commercial fashion photography. Macro details on fabric texture.";
      }

      const parts: any[] = [];
      if (params.isCloneMode && params.referenceFlatlayBase64) {
         const p = parseBase64ToPart(params.referenceFlatlayBase64);
         if (p) parts.push(p);
      }

      params.garmentBase64s.forEach(img => {
         const p = parseBase64ToPart(img);
         if (p) parts.push(p);
      });
      parts.push({ text: promptText });

      try {
         const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts },
            config: { responseModalities: [Modality.IMAGE] },
         });
         const candidate = response.candidates?.[0];
         const resultPart = candidate?.content?.parts?.find(p => p.inlineData);
         if (resultPart?.inlineData) return `data:${resultPart.inlineData.mimeType}; base64, ${resultPart.inlineData.data} `;
         throw new Error('Flatlay synthesis stalled.');
      } catch (error) { throw error; }
   },

   generateSocialPost: async (params: SocialPostParams) => {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const promptText = `CAMPAIGN AD DESIGN: Cinematic visual creative for ${params.platform}.Direction: ${params.style}. Premium lighting.No text overlays.Photorealistic result.`;

      const parts: any[] = [];
      params.garmentBase64s.forEach(img => {
         const p = parseBase64ToPart(img);
         if (p) parts.push(p);
      });
      parts.push({ text: promptText });

      try {
         const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts },
            config: { responseModalities: [Modality.IMAGE] },
         });
         const candidate = response.candidates?.[0];
         const resultPart = candidate?.content?.parts?.find(p => p.inlineData);
         if (resultPart?.inlineData) return `data:${resultPart.inlineData.mimeType}; base64, ${resultPart.inlineData.data} `;
         throw new Error('Ad creative production failed.');
      } catch (error) { throw error; }
   }
};

// --- New Components for Landing/Auth/Pricing ---

const Sidebar = ({ activeView, setActiveView, onNewSession, isOpen, toggleSidebar }: any) => {
   return (
      <>
         {/* Overlay for mobile */}
         {isOpen && <div className="fixed inset-0 bg-black/80 z-40 lg:hidden backdrop-blur-sm" onClick={toggleSidebar} />}

         <aside className={`
            fixed inset-y-0 left-0 z-50 w-64 bg-black border-r border-white/10 flex flex-col transition-transform duration-300 md:relative md:translate-x-0
            ${isOpen ? 'translate-x-0' : '-translate-x-full'}
         `}>
            {/* Header */}
            <div className="h-16 flex items-center px-6 border-b border-[#1F1F1F]">
               <div className="w-8 h-8 bg-violet-600 rounded-lg flex items-center justify-center mr-3 shadow-lg shadow-violet-900/20">
                  <Aperture className="text-white w-4 h-4" />
               </div>
               <span className="font-black text-lg tracking-tight">Outfit AIStudio</span>
            </div>

            {/* New Project Button */}
            <div className="p-4">
               <button
                  onClick={() => { onNewSession(); if (window.innerWidth < 1024) toggleSidebar(); }}
                  className="w-full bg-white text-black h-10 rounded-lg font-bold text-xs uppercase tracking-wider hover:bg-gray-200 transition-colors flex items-center justify-center gap-2"
               >
                  <Plus size={16} /> New Session
               </button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-2 space-y-1 py-2">
               {[
                  { id: 'projects', icon: Layers, label: 'Projects' },
                  { id: 'assets', icon: CloudUpload, label: 'Assets' },
                  { id: 'templates', icon: Layout, label: 'Templates' },
               ].map(item => (
                  <button
                     key={item.id}
                     onClick={() => { setActiveView(item.id); if (window.innerWidth < 1024) toggleSidebar(); }}
                     className={`w - full flex items - center gap - 3 px - 4 py - 2.5 rounded - lg text - sm font - medium transition - all ${activeView === item.id ? 'bg-[#1A1A1A] text-white' : 'text-gray-500 hover:text-gray-300 hover:bg-[#151515]'} `}
                  >
                     <item.icon size={18} />
                     {item.label}
                  </button>
               ))}
            </nav>

            {/* User / Settings */}
            <div className="p-4 border-t border-[#1F1F1F] space-y-1">
               <button className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-500 hover:text-white transition-colors">
                  <Settings size={18} /> Settings
               </button>
               <button
                  onClick={async () => {
                     await supabase.auth.signOut();
                     // The auth listener in App will handle the redirect
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-red-500 hover:bg-white/5 transition-colors"
               >
                  <span className="w-[18px] flex justify-center"><Trash2 size={16} /></span> Sign Out
               </button>

               <div className="flex items-center gap-3 px-4 py-3 mt-2 rounded-xl bg-[#151515] border border-[#222]">
                  <div className="w-8 h-8 bg-gradient-to-tr from-violet-500 to-fuchsia-500 rounded-full" />
                  <div className="flex-1 overflow-hidden">
                     <p className="text-xs font-bold text-white truncate">Demo User</p>
                     <p className="text-[10px] text-gray-500 truncate">Pro Plan</p>
                  </div>
               </div>
            </div>
         </aside>
      </>
   );
};

const JobCard = ({ job, onUseAsRef }: any) => {
   const isProcessing = job.status === 'processing';
   const isFailed = job.status === 'failed';

   return (
      <div className="group relative bg-[#111] border border-[#222] rounded-2xl overflow-hidden hover:border-[#333] transition-all flex flex-col">
         {/* Image Area */}
         <div className="aspect-[3/4] bg-[#050505] relative flex items-center justify-center overflow-hidden">
            {isProcessing ? (
               <div className="flex flex-col items-center gap-3">
                  <Loader2 className="animate-spin text-violet-500" size={24} />
                  <span className="text-[10px] font-black uppercase tracking-widest text-gray-600 animate-pulse">Rendering</span>
               </div>
            ) : isFailed ? (
               <div className="flex flex-col items-center gap-2 text-red-500 p-4 text-center">
                  <AlertCircle size={24} />
                  <span className="text-xs font-bold">Generation Failed</span>
                  <span className="text-[10px] text-gray-600">{job.error}</span>
               </div>
            ) : (
               <img src={job.result} alt="Result" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
            )}

            {/* Overlay Actions */}
            {!isProcessing && !isFailed && (
               <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 backdrop-blur-[2px]">
                  <button
                     onClick={() => {
                        const link = document.createElement('a');
                        link.href = job.result;
                        link.download = `snapshop - ${job.jobId}.png`;
                        link.click();
                     }}
                     className="bg-white text-black px-4 py-2 rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-2 hover:scale-105 transition-transform"
                  >
                     <Download size={14} /> Download
                  </button>
                  {job.type === 'vto' && (
                     <button
                        onClick={() => onUseAsRef(job.result)}
                        className="bg-[#222] text-white border border-[#444] px-4 py-2 rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-2 hover:bg-[#333] transition-colors"
                     >
                        <Copy size={14} /> Use as Ref
                     </button>
                  )}
               </div>
            )}
         </div>

         {/* Info Footer */}
         <div className="p-3 bg-[#111] border-t border-[#222] flex items-center justify-between">
            <div>
               <div className="flex items-center gap-2 mb-1">
                  <span className={`w - 1.5 h - 1.5 rounded - full ${isProcessing ? 'bg-yellow-500 animate-pulse' : isFailed ? 'bg-red-500' : 'bg-green-500'} `} />
                  <span className="text-[10px] font-bold text-gray-400 uppercase">{job.type}</span>
               </div>
               <p className="text-[10px] text-gray-600 font-mono truncate w-32">{job.jobId.slice(0, 8)}</p>
            </div>
            {!isProcessing && !isFailed && (
               <div className="flex gap-1">
                  <button className="p-1.5 text-gray-500 hover:text-white rounded-md hover:bg-[#222] transition-colors">
                     <Eye size={14} />
                  </button>
               </div>
            )}
         </div>
      </div>
   );
};

const GenerationForm = ({ onJobSubmit, activeTab, refModel, setRefModel }: any) => {
   const [garments, setGarments] = useState<string[]>([]);
   const [refFlatlay, setRefFlatlay] = useState<string | null>(null);

   // VTO State
   const [gender, setGender] = useState('Female');
   const [ethnicity, setEthnicity] = useState('East Asian');
   const [customEthnicity, setCustomEthnicity] = useState('');
   const [ageRange, setAgeRange] = useState('25-30');
   const [pose, setPose] = useState('Standing - Relaxed front');
   const [customPose, setCustomPose] = useState('');
   const [lighting, setLighting] = useState('Soft Studio');
   const [customLighting, setCustomLighting] = useState('');
   const [customBackground, setCustomBackground] = useState('');
   const [isContextual, setIsContextual] = useState(false);
   const [garmentDescription, setGarmentDescription] = useState('');

   // Flatlay State
   const [productDetail, setProductDetail] = useState('');
   const [arrangementStyle, setArrangementStyle] = useState('Knolling (90-degree alignment)');
   const [compositionFocus, setCompositionFocus] = useState('Central Hero Focus');
   const [surfaceMaterial, setSurfaceMaterial] = useState('Seamless White Paper');
   const [props, setProps] = useState('Minimalist');
   const [flatlayDesc, setFlatlayDesc] = useState('');
   const [isCloneMode, setIsCloneMode] = useState(false);
   const [clonePrompt, setClonePrompt] = useState('');

   // Social State
   const [socialStyle, setSocialStyle] = useState('Minimalist');
   const [platform, setPlatform] = useState('Instagram Story');

   const [isEnhancing, setIsEnhancing] = useState(false);

   const handleGarmentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) {
         const newImages: string[] = [];
         for (const file of Array.from(e.target.files)) {
            try {
               const img = await processFile(file);
               newImages.push(img);
            } catch (e) {
               console.error("Skipping unsupported file", file.name, e);
            }
         }
         setGarments(prev => [...prev, ...newImages]);
      }
   };

   const handleRefUpload = async (e: React.ChangeEvent<HTMLInputElement>, setter: any) => {
      if (e.target.files?.[0]) {
         try {
            const img = await processFile(e.target.files[0]);
            setter(img);
         } catch (e) {
            console.error("File processing failed", e);
         }
      }
   };

   const removeGarment = (index: number) => {
      setGarments(prev => prev.filter((_, i) => i !== index));
   };

   const handleEnhance = async () => {
      setIsEnhancing(true);
      try {
         const enhanced = await snapshopService.enhancePrompt({
            productDetail, arrangement: arrangementStyle, composition: compositionFocus, surface: surfaceMaterial, props, lighting
         });
         setFlatlayDesc(enhanced);
      } catch (e) { console.error(e); }
      setIsEnhancing(false);
   };

   const handleDNAExtraction = async () => {
      if (!refFlatlay) return;
      setIsEnhancing(true);
      try {
         const dna = await snapshopService.describeBlueprint(refFlatlay);
         setClonePrompt(dna);
      } catch (e) { console.error(e); }
      setIsEnhancing(false);
   };

   const handleSubmit = () => {
      if (garments.length === 0) {
         alert("Please upload at least one product image.");
         return;
      }

      const jobId = Math.random().toString(36).substr(2, 9);

      if (activeTab === 'Synthetic Model') {
         onJobSubmit({
            jobId,
            type: 'vto',
            garmentBase64s: garments,
            referenceModelBase64: refModel,
            gender, ethnicity, customEthnicity, ageRange, pose, customPose, lighting, customLighting, customBackground, isContextual, garmentDescription
         });
      } else if (activeTab === 'Flatlay Studio') {
         onJobSubmit({
            jobId,
            type: 'flatlay',
            garmentBase64s: garments,
            referenceFlatlayBase64: refFlatlay,
            isCloneMode: isCloneMode && !!refFlatlay,
            clonePrompt,
            productDetail, arrangementStyle, compositionFocus, surfaceMaterial, props, lighting, description: flatlayDesc
         });
      } else {
         onJobSubmit({
            jobId,
            type: 'social',
            garmentBase64s: garments,
            style: socialStyle,
            platform
         });
      }
   };

   return (
      <div className="space-y-8 pb-10">
         {/* Image Uploader */}
         <div className="space-y-3">
            <label className="text-xs font-black text-gray-400 uppercase tracking-widest flex justify-between items-center">
               <span>Input Products ({garments.length})</span>
               <span className="text-violet-500 cursor-pointer hover:text-violet-400 transition-colors" onClick={() => setGarments([])}>Clear All</span>
            </label>
            <div className="grid grid-cols-4 gap-2">
               {garments.map((img, i) => (
                  <div key={i} className="relative aspect-square rounded-xl overflow-hidden border border-[#333] group">
                     <img src={img} className="w-full h-full object-cover" />
                     <button onClick={() => removeGarment(i)} className="absolute top-1 right-1 bg-black/80 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                        <X size={12} />
                     </button>
                  </div>
               ))}
               <label className="aspect-square rounded-xl border border-dashed border-[#333] hover:border-gray-500 hover:bg-[#1A1A1A] transition-all flex flex-col items-center justify-center cursor-pointer text-gray-500 hover:text-gray-300">
                  <Plus size={24} className="mb-1" />
                  <span className="text-[10px] font-bold uppercase">Add</span>
                  <input type="file" className="hidden" multiple onChange={handleGarmentUpload} accept="image/*" />
               </label>
            </div>
         </div>

         {/* Tab Specific Forms */}
         {activeTab === 'Synthetic Model' && (
            <div className="space-y-6 animate-in fade-in duration-500">

               {/* Reference Model Toggle */}
               <div className="bg-[#151515] rounded-xl p-4 border border-[#222]">
                  <div className="flex justify-between items-start mb-4">
                     <div>
                        <h4 className="text-sm font-bold text-white">Reference Model</h4>
                        <p className="text-[10px] text-gray-500 mt-1">Upload a specific person to dress (Optional)</p>
                     </div>
                     {refModel && <button onClick={() => setRefModel(null)} className="text-red-500 hover:text-red-400"><Trash2 size={16} /></button>}
                  </div>
                  {refModel ? (
                     <div className="aspect-[3/4] w-full bg-[#050505] rounded-lg overflow-hidden border border-[#333]">
                        <img src={refModel} className="w-full h-full object-contain" />
                     </div>
                  ) : (
                     <label className="block w-full h-24 border border-dashed border-[#333] rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-[#1A1A1A] transition-colors text-gray-500">
                        <User size={20} className="mb-2" />
                        <span className="text-[10px] font-bold uppercase">Upload Model</span>
                        <input type="file" className="hidden" onChange={(e) => handleRefUpload(e, setRefModel)} accept="image/*" />
                     </label>
                  )}
               </div>

               {/* Garment Description */}
               <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Garment Description (Optional)</label>
                  <textarea
                     placeholder="e.g. A flowy red silk summer dress with floral patterns and spaghetti straps..."
                     value={garmentDescription}
                     onChange={(e) => setGarmentDescription(e.target.value)}
                     className="w-full bg-[#1A1A1A] border border-[#333] text-white text-sm rounded-lg px-3 py-2.5 outline-none focus:border-violet-500 min-h-[80px]"
                  />
               </div>

               {/* Model Specs (Disabled if ref model is active? No, maybe allow override or just hide) */}
               {!refModel && (
                  <>
                     <div className="space-y-4">
                        <div>
                           <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Gender & Age</label>
                           <div className="flex gap-2">
                              <select value={gender} onChange={(e) => setGender(e.target.value)} className="w-1/2 bg-[#1A1A1A] border border-[#333] text-white text-sm rounded-lg px-3 py-2.5 outline-none focus:border-violet-500">
                                 {['Female', 'Male', 'Boy', 'Girl', 'Infant'].map(o => <option key={o}>{o}</option>)}
                              </select>
                              <select value={ageRange} onChange={(e) => setAgeRange(e.target.value)} className="w-1/2 bg-[#1A1A1A] border border-[#333] text-white text-sm rounded-lg px-3 py-2.5 outline-none focus:border-violet-500">
                                 {['18-24', '25-30', '30-40', '40-50', '50+'].map(o => <option key={o}>{o}</option>)}
                              </select>
                           </div>
                        </div>

                        <div>
                           <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Ethnicity</label>
                           <select value={ethnicity} onChange={(e) => setEthnicity(e.target.value)} className="w-full bg-[#1A1A1A] border border-[#333] text-white text-sm rounded-lg px-3 py-2.5 outline-none focus:border-violet-500">
                              {ETHNICITY_OPTIONS.map(o => <option key={o}>{o}</option>)}
                           </select>
                           {ethnicity === 'Other' && (
                              <input type="text" placeholder="Specific ethnicity..." value={customEthnicity} onChange={(e) => setCustomEthnicity(e.target.value)} className="mt-2 w-full bg-[#1A1A1A] border border-[#333] text-white text-sm rounded-lg px-3 py-2.5 outline-none focus:border-violet-500" />
                           )}
                        </div>
                     </div>
                  </>
               )}

               <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Pose & Action</label>
                  <select value={pose} onChange={(e) => setPose(e.target.value)} className="w-full bg-[#1A1A1A] border border-[#333] text-white text-sm rounded-lg px-3 py-2.5 outline-none focus:border-violet-500 mb-2">
                     {(gender === 'Male' ? MALE_POSES : (gender === 'Boy' || gender === 'Girl' || gender === 'Infant') ? KIDS_POSES : FEMALE_POSES).map(o => <option key={o}>{o}</option>)}
                  </select>
                  {pose === 'Other' && (
                     <input type="text" placeholder="Describe custom pose..." value={customPose} onChange={(e) => setCustomPose(e.target.value)} className="w-full bg-[#1A1A1A] border border-[#333] text-white text-sm rounded-lg px-3 py-2.5 outline-none focus:border-violet-500" />
                  )}
               </div>

               <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Environment</label>
                  <div className="flex items-center gap-2 mb-3">
                     <button onClick={() => setIsContextual(false)} className={`flex - 1 py - 2 text - xs font - bold rounded - lg border ${!isContextual ? 'bg-white text-black border-white' : 'bg-[#1A1A1A] text-gray-500 border-[#333] hover:border-gray-500'} `}>Studio</button>
                     <button onClick={() => setIsContextual(true)} className={`flex - 1 py - 2 text - xs font - bold rounded - lg border ${isContextual ? 'bg-white text-black border-white' : 'bg-[#1A1A1A] text-gray-500 border-[#333] hover:border-gray-500'} `}>Lifestyle</button>
                  </div>
                  {isContextual ? (
                     <textarea placeholder="Describe the background location (e.g. Modern Parisian Cafe)..." value={customBackground} onChange={(e) => setCustomBackground(e.target.value)} className="w-full bg-[#1A1A1A] border border-[#333] text-white text-sm rounded-lg px-3 py-2.5 outline-none focus:border-violet-500 min-h-[80px]" />
                  ) : (
                     <select value={lighting} onChange={(e) => setLighting(e.target.value)} className="w-full bg-[#1A1A1A] border border-[#333] text-white text-sm rounded-lg px-3 py-2.5 outline-none focus:border-violet-500">
                        {LIGHTING_OPTIONS.map(o => <option key={o}>{o}</option>)}
                     </select>
                  )}
               </div>
            </div>
         )}

         {activeTab === 'Flatlay Studio' && (
            <div className="space-y-6 animate-in fade-in duration-500">
               {/* Clone Mode */}
               <div className="bg-[#151515] rounded-xl p-4 border border-[#222]">
                  <div className="flex items-center justify-between mb-2">
                     <div className="flex items-center gap-2">
                        <div className={`w - 3 h - 3 rounded - full ${isCloneMode ? 'bg-green-500 shadow-green-500/50 shadow-lg' : 'bg-gray-600'} `} />
                        <span className="text-sm font-bold">Style Clone Mode</span>
                     </div>
                     <button
                        onClick={() => setIsCloneMode(!isCloneMode)}
                        className={`w - 10 h - 5 rounded - full relative transition - colors ${isCloneMode ? 'bg-green-500' : 'bg-[#333]'} `}
                     >
                        <div className={`absolute top - 1 left - 1 w - 3 h - 3 bg - white rounded - full transition - transform ${isCloneMode ? 'translate-x-5' : 'translate-x-0'} `} />
                     </button>
                  </div>

                  {isCloneMode && (
                     <div className="mt-4 space-y-3">
                        <p className="text-[10px] text-gray-500 leading-relaxed">Upload an inspirational image. The AI will analyze and replicate its composition, lighting, and surface texture for your products.</p>

                        {!refFlatlay ? (
                           <label className="block w-full h-32 border border-dashed border-[#333] rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-[#1A1A1A] transition-colors text-gray-500">
                              <ImageIconAlt size={20} className="mb-2" />
                              <span className="text-[10px] font-bold uppercase">Upload Style Reference</span>
                              <input type="file" className="hidden" onChange={(e) => handleRefUpload(e, setRefFlatlay)} accept="image/*" />
                           </label>
                        ) : (
                           <div className="relative rounded-lg overflow-hidden border border-[#333]">
                              <img src={refFlatlay} className="w-full h-40 object-cover opacity-50" />
                              <div className="absolute inset-0 flex items-center justify-center flex-col gap-2 p-4">
                                 <button onClick={handleDNAExtraction} disabled={isEnhancing} className="bg-white/10 backdrop-blur-md border border-white/20 text-white px-4 py-2 rounded-full text-xs font-bold hover:bg-white/20 flex items-center gap-2">
                                    {isEnhancing ? <Loader2 className="animate-spin" size={14} /> : <Wand2 size={14} />} Extract Style DNA
                                 </button>
                                 <button onClick={() => setRefFlatlay(null)} className="absolute top-2 right-2 p-1 bg-black/50 rounded-full text-white hover:bg-red-500"><X size={14} /></button>
                              </div>
                              {clonePrompt && (
                                 <div className="absolute bottom-0 left-0 right-0 bg-black/80 backdrop-blur-md p-2 text-[10px] text-gray-300 border-t border-white/10">
                                    <span className="text-blue-400 font-bold uppercase">DNA:</span> {clonePrompt.slice(0, 80)}...
                                 </div>
                              )}
                           </div>
                        )}
                     </div>
                  )}
               </div>

               {!isCloneMode && (
                  <>
                     <div>
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Composition</label>
                        <div className="grid grid-cols-2 gap-2 mb-2">
                           <select value={arrangementStyle} onChange={(e) => setArrangementStyle(e.target.value)} className="bg-[#1A1A1A] border border-[#333] text-white text-xs rounded-lg px-3 py-2.5 outline-none">
                              {ARRANGEMENT_STYLES.map(o => <option key={o}>{o}</option>)}
                           </select>
                           <select value={compositionFocus} onChange={(e) => setCompositionFocus(e.target.value)} className="bg-[#1A1A1A] border border-[#333] text-white text-xs rounded-lg px-3 py-2.5 outline-none">
                              {['Central Hero', 'Grid', 'Knolling', 'Scatter', 'Minimal'].map(o => <option key={o}>{o}</option>)}
                           </select>
                        </div>
                     </div>
                     <div>
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Surface & Props</label>
                        <select value={surfaceMaterial} onChange={(e) => setSurfaceMaterial(e.target.value)} className="w-full bg-[#1A1A1A] border border-[#333] text-white text-xs rounded-lg px-3 py-2.5 outline-none mb-2">
                           {SURFACE_OPTIONS.flatMap(g => g.options.map(o => <option key={o} value={o}>{g.category}: {o}</option>))}
                        </select>
                        <input type="text" placeholder="Props (e.g. dried flowers, vintage books)..." value={props} onChange={(e) => setProps(e.target.value)} className="w-full bg-[#1A1A1A] border border-[#333] text-white text-xs rounded-lg px-3 py-2.5 outline-none" />
                     </div>

                     <div>
                        <div className="flex justify-between items-center mb-2">
                           <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">AI Prompt Builder</label>
                           <button onClick={handleEnhance} disabled={isEnhancing} className="text-[10px] text-blue-400 font-bold hover:text-white flex items-center gap-1">
                              {isEnhancing ? <Loader2 className="animate-spin" size={10} /> : <Sparkles size={10} />} Enhance
                           </button>
                        </div>
                        <textarea
                           value={flatlayDesc}
                           onChange={(e) => setFlatlayDesc(e.target.value)}
                           placeholder="Describe the desired image scene in detail..."
                           className="w-full bg-[#1A1A1A] border border-[#333] text-white text-sm rounded-lg px-3 py-2.5 outline-none focus:border-violet-500 min-h-[100px] font-mono text-xs leading-relaxed"
                        />
                     </div>
                  </>
               )}
            </div>
         )}

         {activeTab === 'Social Post' && (
            <div className="space-y-6 animate-in fade-in duration-500">
               <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Platform</label>
                  <div className="grid grid-cols-2 gap-2">
                     {['Instagram Story', 'Instagram Post', 'TikTok Cover', 'Pinterest Pin'].map(p => (
                        <button
                           key={p}
                           onClick={() => setPlatform(p)}
                           className={`py - 3 px - 2 rounded - lg text - xs font - bold border transition - all ${platform === p ? 'bg-white text-black border-white' : 'bg-[#1A1A1A] text-gray-500 border-[#333] hover:border-gray-500'} `}
                        >
                           {p}
                        </button>
                     ))}
                  </div>
               </div>

               <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Visual Style</label>
                  <select value={socialStyle} onChange={(e) => setSocialStyle(e.target.value)} className="w-full bg-[#1A1A1A] border border-[#333] text-white text-sm rounded-lg px-3 py-2.5 outline-none focus:border-violet-500">
                     {['Minimalist', 'Bold & Colorful', 'Luxury / High-End', 'Vintage / Retro', 'Urban Street', 'Nature / Organic'].map(o => <option key={o}>{o}</option>)}
                  </select>
               </div>
            </div>
         )}

         {/* Generate Button */}
         <div className="pt-4 border-t border-[#1F1F1F]">
            <button
               onClick={handleSubmit}
               className="w-full group relative bg-violet-600 hover:bg-violet-500 text-white font-black py-4 rounded-xl transition-all shadow-xl shadow-violet-900/20 overflow-hidden"
            >
               <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
               <div className="flex items-center justify-center gap-2">
                  <Sparkles size={18} className="animate-pulse" />
                  <span className="uppercase tracking-wider text-sm">Generate {activeTab}</span>
               </div>
            </button>
            <p className="text-center text-[10px] text-gray-600 mt-3">Estimated cost: 1 credit • <span className="underline cursor-pointer hover:text-gray-400">View Quota</span></p>
         </div>
      </div>
   );
};

const Navbar = ({ onNavigate, currentPage }: { onNavigate: (page: string) => void, currentPage: string }) => {
   return (
      <nav className="flex items-center justify-between px-6 py-4 bg-black/50 backdrop-blur-md border-b border-white/10 sticky top-0 z-50">
         <div className="flex items-center gap-2 cursor-pointer" onClick={() => onNavigate('landing')}>
            <div className="w-8 h-8 bg-violet-600 rounded-lg flex items-center justify-center shadow-lg shadow-violet-600/20">
               <Aperture className="text-white w-5 h-5" />
            </div>
            <span className="text-white font-black text-lg tracking-tight">Outfit AIStudio</span>
         </div>
         <div className="hidden md:flex items-center gap-8">
            <button onClick={() => onNavigate('landing')} className={`text - sm font - bold transition - colors ${currentPage === 'landing' ? 'text-white' : 'text-gray-400 hover:text-white'} `}>Features</button>
            <button onClick={() => onNavigate('pricing')} className={`text - sm font - bold transition - colors ${currentPage === 'pricing' ? 'text-white' : 'text-gray-400 hover:text-white'} `}>Pricing</button>
            <button onClick={() => onNavigate('landing')} className="text-sm font-bold text-gray-400 hover:text-white transition-colors">Showcase</button>
            <button onClick={() => onNavigate('auth')} className="text-sm font-bold text-gray-400 hover:text-white transition-colors">Log in</button>
            <button onClick={() => onNavigate('auth')} className="bg-violet-600 text-white px-5 py-2.5 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-violet-500 transition-all shadow-lg shadow-violet-900/40">
               <Sparkles size={16} /> Start Generating
            </button>
         </div>
         <button onClick={() => onNavigate('auth')} className="md:hidden text-white"><Menu /></button>
      </nav>
   );
};

const ShowcaseCard = ({
   original,
   result,
   originalLabel = "Original",
   resultLabel = "AI Result",
   originalCaption = "Original Product",
   resultCaption = "AI Generated Model"
}: {
   original: string,
   result: string,
   originalLabel?: string,
   resultLabel?: string,
   originalCaption?: string,
   resultCaption?: string
}) => (
   <div className="bg-[#111] rounded-3xl border border-[#222] p-4 hover:border-violet-500/30 transition-all group flex flex-col gap-4 h-full">
      <div className="flex gap-4 h-64 md:h-[300px]">
         <div className="flex-1 relative rounded-2xl overflow-hidden bg-[#050505]">
            <img src={original} className="w-full h-full object-cover opacity-80 transition-opacity group-hover:opacity-100" />
            <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-md text-[10px] font-bold text-gray-300 border border-white/10 tracking-wide uppercase">
               {originalLabel}
            </div>
         </div>
         <div className="flex-1 relative rounded-2xl overflow-hidden bg-[#050505]">
            <img src={result} className="w-full h-full object-cover" />
            <div className="absolute top-3 right-3 bg-violet-600/90 backdrop-blur-md px-2.5 py-1 rounded-md text-[10px] font-bold text-white border border-white/10 flex items-center gap-1.5 shadow-lg shadow-violet-900/40 tracking-wide uppercase">
               <Zap size={10} className="fill-white" /> {resultLabel}
            </div>
         </div>
      </div>
      <div className="flex justify-between items-center px-2 pb-1">
         <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{originalCaption}</p>
         <p className="text-xs font-bold text-violet-400 uppercase tracking-wider">{resultCaption}</p>
      </div>
   </div>
);

const LandingPage = ({ onNavigate }: { onNavigate: (page: string) => void }) => {
   return (
      <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-violet-500/30">
         <Navbar onNavigate={onNavigate} currentPage="landing" />

         {/* Hero Section */}
         <section className="relative pt-32 pb-20 px-6 overflow-hidden flex flex-col items-center text-center">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-violet-600/20 rounded-full blur-[120px] pointer-events-none" />

            <div className="flex items-center gap-3 mb-8 relative z-10 animate-in slide-in-from-bottom-4 fade-in duration-700">
               <span className="bg-[#1A1A1A] border border-white/10 text-gray-400 text-[10px] font-mono px-2 py-1 rounded">v2.0</span>
               <span className="bg-[#1E1B4B] border border-violet-500/30 text-violet-300 text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-pulse" /> GEN-2 MODELS
               </span>
            </div>

            <h1 className="text-5xl md:text-7xl font-black tracking-tight mb-6 leading-[1.1] relative z-10 max-w-4xl">
               Studio Quality.<br />
               <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-fuchsia-400">Zero Studio Costs.</span>
            </h1>

            <p className="text-gray-400 text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed relative z-10">
               Transform amateur product shots into professional e-commerce assets instantly. Virtual Try-On, AI Models, and Scene Generation in one platform.
            </p>

            <div className="flex flex-col md:flex-row items-center justify-center gap-4 relative z-10 w-full md:w-auto">
               <button onClick={() => onNavigate('auth')} className="w-full md:w-auto px-8 py-4 bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-bold text-sm transition-all shadow-[0_0_40px_rgba(139,92,246,0.3)] flex items-center justify-center gap-2">
                  Start Creating Free <ArrowRight size={16} />
               </button>
               <button onClick={() => onNavigate('pricing')} className="w-full md:w-auto px-8 py-4 bg-[#1A1A1A] hover:bg-[#252525] text-white border border-white/10 rounded-xl font-bold text-sm transition-all">
                  View Pricing
               </button>
            </div>
         </section>

         {/* How it Works Section - Updated Design */}
         <section className="py-24 bg-[#050505] relative z-10 border-t border-white/5">
            <div className="max-w-7xl mx-auto px-6">
               <div className="text-center mb-16">
                  <h2 className="text-4xl md:text-5xl font-black tracking-tight mb-4 text-white">How it Works</h2>
                  <p className="text-gray-400 text-lg">Turn simple product photos into lifestyle masterpieces in seconds.</p>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <ShowcaseCard
                     original="https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&q=80&w=800"
                     result="https://images.unsplash.com/photo-1503341455253-b2e72333dbdb?auto=format&fit=crop&q=80&w=800"
                     originalCaption="Original Product"
                     resultCaption="AI Generated Model"
                  />
                  <ShowcaseCard
                     original="https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&q=80&w=800"
                     result="https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&q=80&w=800"
                     originalCaption="Original Product"
                     resultCaption="AI Generated Scene"
                  />
                  <div className="md:col-span-2">
                     <ShowcaseCard
                        original="https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&q=80&w=800"
                        result="https://images.unsplash.com/photo-1599643478518-17488fbbcd75?auto=format&fit=crop&q=80&w=800"
                        originalCaption="Original Jewelry"
                        resultCaption="AI Generated Model"
                     />
                  </div>
               </div>
            </div>
         </section>

         {/* Features Grid */}
         <section className="py-24 bg-[#080808] border-t border-white/5">
            <div className="max-w-6xl mx-auto px-6">
               <div className="text-center mb-20">
                  <h2 className="text-4xl md:text-5xl font-black tracking-tight mb-6 text-white">Why Outfit AI Studio?</h2>
                  <p className="text-gray-400 text-lg max-w-2xl mx-auto">Built for modern e-commerce brands that move faster than traditional logistics allow.</p>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                     { icon: Camera, title: 'Mobile to Studio', text: 'Convert unprofessional mobile photos into high-end e-commerce product photography instantly.' },
                     { icon: ShoppingBag, title: 'Virtual Try-On', text: 'Visualize clothing on diverse AI models without booking a photoshoot.' },
                     { icon: Layout, title: 'Professional Flatlays', text: 'Generate stunning top-down product arrangements with customizable lighting.' },
                     { icon: Smartphone, title: 'Social Media', text: 'Create engaging lifestyle posts and stories optimized for Instagram & TikTok.' },
                     { icon: Cpu, title: 'Generative AI', text: 'Leveraging advanced Gemini 2.5 models for unmatched photorealism.' },
                     { icon: ShieldCheck, title: 'Commercial Rights', text: 'Full commercial ownership of every image you generate. Ready for your store.' },
                  ].map((feat, i) => (
                     <div key={i} className="bg-[#111] border border-[#222] p-8 rounded-3xl hover:border-violet-500/30 transition-all group">
                        <div className="w-12 h-12 bg-violet-500/10 rounded-xl flex items-center justify-center text-violet-500 mb-6 group-hover:scale-110 transition-transform">
                           <feat.icon size={24} />
                        </div>
                        <h3 className="text-xl font-bold text-white mb-3">{feat.title}</h3>
                        <p className="text-gray-400 leading-relaxed text-sm">{feat.text}</p>
                     </div>
                  ))}
               </div>
            </div>
         </section>

         {/* Footer */}
         <footer className="py-12 border-t border-[#111] bg-[#050505] text-center">
            <div className="flex flex-col items-center gap-6">
               <p className="text-gray-500 text-sm">&copy; 2025 Outfit AIStudio. All rights reserved.</p>
               <div className="flex gap-6 text-sm font-bold text-gray-500">
                  <a href="#" className="hover:text-white transition-colors">Privacy</a>
                  <a href="#" className="hover:text-white transition-colors">Terms</a>
                  <a href="#" className="hover:text-white transition-colors">Support</a>
               </div>
            </div>
         </footer>
      </div>
   );
};

const PricingPage = ({ onNavigate }: { onNavigate: (page: string) => void }) => {
   return (
      <div className="min-h-screen bg-[#050505] text-white">
         <Navbar onNavigate={onNavigate} currentPage="pricing" />
         <div className="py-20 px-6 max-w-7xl mx-auto">
            <div className="text-center mb-16">
               <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-4">Simple, Transparent Pricing</h1>
               <p className="text-gray-500 text-lg">Choose the plan that fits your creative needs.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
               {/* Starter */}
               <div className="bg-[#111] border border-[#222] rounded-3xl p-8 flex flex-col hover:border-violet-500/30 transition-all">
                  <div className="mb-4">
                     <span className="text-xs font-black uppercase tracking-widest text-gray-500">Starter</span>
                  </div>
                  <div className="mb-6">
                     <span className="text-4xl font-black">$0</span>
                     <span className="text-gray-500">/mo</span>
                  </div>
                  <p className="text-gray-400 text-sm mb-8">Perfect for exploring the power of AI photography.</p>
                  <button onClick={() => onNavigate('auth')} className="w-full py-3 bg-[#222] hover:bg-[#333] text-white rounded-xl font-bold text-sm transition-all mb-8">Get Started Free</button>
                  <div className="space-y-4 flex-1">
                     {['5 Generations / month', 'Standard Resolution', '1 User Seat', 'Public Gallery'].map(feat => (
                        <div key={feat} className="flex items-center gap-3 text-sm text-gray-500">
                           <Check size={16} className="text-gray-600" /> {feat}
                        </div>
                     ))}
                  </div>
               </div>

               {/* Lite */}
               <div className="bg-[#111] border border-[#222] rounded-3xl p-8 flex flex-col hover:border-violet-500/30 transition-all">
                  <div className="mb-4">
                     <span className="text-xs font-black uppercase tracking-widest text-emerald-500">Lite</span>
                  </div>
                  <div className="mb-6">
                     <span className="text-4xl font-black">$9</span>
                     <span className="text-gray-500">/mo</span>
                  </div>
                  <p className="text-gray-400 text-sm mb-8">Great for creators starting out.</p>
                  <button onClick={() => onNavigate('auth')} className="w-full py-3 bg-[#222] hover:bg-[#333] text-white rounded-xl font-bold text-sm transition-all mb-8 border border-white/5">Get Started</button>
                  <div className="space-y-4 flex-1">
                     {['100 Generations / month', 'Standard Resolution', '1 User Seat', 'Commercial License'].map(feat => (
                        <div key={feat} className="flex items-center gap-3 text-sm text-gray-300">
                           <Check size={16} className="text-emerald-500" /> {feat}
                        </div>
                     ))}
                  </div>
               </div>

               {/* Pro */}
               <div className="bg-[#111] border border-violet-600 rounded-3xl p-8 flex flex-col relative overflow-hidden transform md:scale-105 shadow-2xl shadow-violet-900/20 z-10">
                  <div className="absolute top-0 right-0 bg-violet-600 text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-bl-xl">Popular</div>
                  <div className="mb-4">
                     <span className="text-xs font-black uppercase tracking-widest text-violet-500">Pro Creative</span>
                  </div>
                  <div className="mb-6">
                     <span className="text-4xl font-black">$29</span>
                     <span className="text-gray-500">/mo</span>
                  </div>
                  <p className="text-gray-400 text-sm mb-8">For brands and creators needing daily content.</p>
                  <button onClick={() => onNavigate('auth')} className="w-full py-3 bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-bold text-sm transition-all mb-8 shadow-lg shadow-violet-900/30">Start Pro Trial</button>
                  <div className="space-y-4 flex-1">
                     {['500 Generations / month', '4K Ultra-HD Export', 'Priority Processing', 'Commercial License', 'Custom Model DNA'].map(feat => (
                        <div key={feat} className="flex items-center gap-3 text-sm text-white">
                           <Check size={16} className="text-violet-500" /> {feat}
                        </div>
                     ))}
                  </div>
               </div>

               {/* Enterprise */}
               <div className="bg-[#111] border border-[#222] rounded-3xl p-8 flex flex-col hover:border-violet-500/30 transition-all">
                  <div className="mb-4">
                     <span className="text-xs font-black uppercase tracking-widest text-fuchsia-500">Enterprise</span>
                  </div>
                  <div className="mb-6">
                     <span className="text-4xl font-black">Custom</span>
                  </div>
                  <p className="text-gray-400 text-sm mb-8">Scalable solutions for large retail teams.</p>
                  <button onClick={() => onNavigate('auth')} className="w-full py-3 bg-white hover:bg-gray-200 text-black rounded-xl font-bold text-sm transition-all mb-8">Contact Sales</button>
                  <div className="space-y-4 flex-1">
                     {['Unlimited Generations', 'API Access', 'Custom Model Training', 'Dedicated Support', 'SSO & Security'].map(feat => (
                        <div key={feat} className="flex items-center gap-3 text-sm text-gray-300">
                           <Check size={16} className="text-fuchsia-500" /> {feat}
                        </div>
                     ))}
                  </div>
               </div>
            </div>
         </div>
      </div>
   );
};

const AuthPage = ({ onLogin, onNavigate }: { onLogin: () => void, onNavigate: (page: string) => void }) => {
   const [isLogin, setIsLogin] = useState(true);
   const [email, setEmail] = useState('');
   const [password, setPassword] = useState('');
   const [loading, setLoading] = useState(false);
   const [error, setError] = useState<string | null>(null);

   const handleAuth = async () => {
      setLoading(true);
      setError(null);
      try {
         if (isLogin) {
            const { error } = await supabase.auth.signInWithPassword({
               email,
               password,
            });
            if (error) throw error;
         } else {
            const { error } = await supabase.auth.signUp({
               email,
               password,
               options: {
                  data: {
                     full_name: email.split('@')[0], // Default name
                     avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}` // Auto avatar
                  }
               }
            });
            if (error) throw error;
         }
         onLogin(); // Navigate to dashboard
      } catch (err: any) {
         setError(err.message);
      } finally {
         setLoading(false);
      }
   };

   return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6 relative overflow-hidden">
         <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-violet-900/20 via-[#050505] to-[#050505]" />
         <div className="w-full max-w-md bg-[#111] border border-[#222] rounded-3xl p-8 relative z-10 shadow-2xl">
            <div className="text-center mb-8">
               <div className="w-12 h-12 bg-violet-600 rounded-2xl flex items-center justify-center shadow-violet-600/30 mx-auto mb-4">
                  <Aperture className="text-white w-6 h-6" />
               </div>
               <h2 className="text-2xl font-black text-white tracking-tight">{isLogin ? 'Welcome Back' : 'Create Account'}</h2>
               <p className="text-gray-500 text-sm mt-2">Enter your details to access Outfit AIStudio.</p>
            </div>

            <div className="space-y-4">
               {error && <div className="text-red-500 text-sm text-center bg-red-500/10 p-2 rounded">{error}</div>}
               <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Email Address</label>
                  <input
                     type="email"
                     value={email}
                     onChange={(e) => setEmail(e.target.value)}
                     className="w-full bg-[#1A1A1A] border border-[#333] rounded-xl px-4 py-3 text-white focus:border-violet-500 outline-none transition-colors"
                     placeholder="you@example.com"
                  />
               </div>
               <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Password</label>
                  <input
                     type="password"
                     value={password}
                     onChange={(e) => setPassword(e.target.value)}
                     className="w-full bg-[#1A1A1A] border border-[#333] rounded-xl px-4 py-3 text-white focus:border-violet-500 outline-none transition-colors"
                     placeholder="••••••••"
                  />
               </div>

               <button
                  onClick={handleAuth}
                  disabled={loading}
                  className="w-full bg-violet-600 hover:bg-violet-500 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-violet-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
               >
                  {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Create Account')}
               </button>

               <div className="relative my-6">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-[#222]"></div></div>
                  <div className="relative flex justify-center text-xs uppercase"><span className="bg-[#111] px-2 text-gray-600 font-bold">Or continue with</span></div>
               </div>


               <button
                  onClick={async () => {
                     const { error } = await supabase.auth.signInWithOAuth({
                        provider: 'google',
                        options: { redirectTo: window.location.origin }
                     });
                     if (error) setError(error.message);
                  }}
                  className="w-full bg-white text-black font-bold py-3.5 rounded-xl transition-all hover:bg-gray-200 flex items-center justify-center gap-2"
               >
                  <svg viewBox="0 0 24 24" className="w-5 h-5"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" /><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" /><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" /><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" /></svg>
                  Continue with Google
               </button>
            </div>

            <div className="mt-8 text-center">
               <p className="text-gray-500 text-sm">
                  {isLogin ? "Don't have an account? " : "Already have an account? "}
                  <button onClick={() => setIsLogin(!isLogin)} className="text-violet-500 font-bold hover:underline">{isLogin ? 'Sign Up' : 'Log In'}</button>
               </p>
            </div>
            <button onClick={() => onNavigate('landing')} className="absolute top-4 right-4 text-gray-600 hover:text-white"><X size={20} /></button>
         </div>
      </div>
   );
};

const Dashboard = () => {
   const [activeView, setActiveView] = useState('projects');
   const [activeTab, setActiveTab] = useState('Synthetic Model');
   const [jobs, setJobs] = useState<any[]>([]);
   const [refModel, setRefModel] = useState<string | null>(null);
   const [isSidebarOpen, setIsSidebarOpen] = useState(false);

   // Mobile View Logic: 'create' or 'results'
   const [mobileTab, setMobileTab] = useState<'create' | 'results'>('create');

   // Load existing jobs using Supabase
   useEffect(() => {
      const loadJobs = async () => {
         try {
            const data = await fetchContent();
            if (data) {
               const loadedJobs = data.map((item: any) => ({
                  jobId: item.id.toString(),
                  type: item.metadata?.type || 'vto',
                  status: 'completed',
                  result: item.image_url,
                  // You might want to map other fields back to the job structure if needed
                  // For now, minimal mapping for display
               }));
               setJobs(prev => [...prev, ...loadedJobs]);
            }
         } catch (e) {
            console.error("Failed to load history", e);
         }
      };
      loadJobs();
   }, []);

   const handleJobSubmit = async (jobData: any) => {
      const newJob = { ...jobData, status: 'processing', result: null, error: null };
      setJobs(prev => [newJob, ...prev]);
      // Auto-switch to results on mobile when a job starts
      if (window.innerWidth < 1024) {
         setMobileTab('results');
      }

      try {
         let result;
         if (jobData.type === 'vto') {
            result = await snapshopService.generateVTO(jobData);
         } else if (jobData.type === 'flatlay') {
            result = await snapshopService.generateFlatlay(jobData);
         } else if (jobData.type === 'social') {
            result = await snapshopService.generateSocialPost(jobData);
         }

         setJobs(prev => prev.map(j => j.jobId === jobData.jobId ? { ...j, status: 'completed', result } : j));

         // --- SUPABASE UPLOAD & INSERT ---
         if (result) {
            try {
               const user = (await supabase.auth.getUser()).data.user;
               if (!user) {
                  console.warn("User not logged in, skipping Supabase save");
                  return;
               }

               // 1. Upload Image
               const fileName = `job_${jobData.jobId}_${Date.now()}.png`;
               const publicUrl = await uploadBase64Image(result, fileName);

               if (publicUrl) {
                  // 2. Insert Record
                  await insertContent({
                     title: `Generated ${jobData.type}`,
                     description: jobData.prompt || 'AI Generation',
                     image_url: publicUrl,
                     user_id: user.id,
                     metadata: { type: jobData.type, ...jobData }
                  });
                  console.log("Saved to Supabase successfully!");
               }
            } catch (dbError) {
               console.error("Failed to save to Supabase:", dbError);
               // We don't fail the job UI if save fails, just log it
            }
         }

      } catch (err: any) {
         console.error(err);
         setJobs(prev => prev.map(j => j.jobId === jobData.jobId ? { ...j, status: 'failed', error: err.message || 'Generation failed' } : j));
      }
   };

   const handleUseAsRef = (img: string) => {
      setRefModel(img);
      setActiveTab('Synthetic Model');
      setMobileTab('create');
   };

   return (
      <div className="flex h-screen overflow-hidden bg-black text-white">
         <Sidebar
            activeView={activeView}
            setActiveView={setActiveView}
            onNewSession={() => { setJobs([]); setRefModel(null); }}
            isOpen={isSidebarOpen}
            toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
         />

         <main className="flex-1 overflow-y-auto relative bg-[#0F0F0F]">
            <header className="h-14 border-b border-[#1F1F1F] flex items-center justify-between px-4 shrink-0 bg-[#0F0F0F] z-10">
               <div className="flex items-center gap-4 w-full overflow-hidden">
                  <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-gray-500 hover:text-white hover:bg-[#1A1A1A] rounded-lg transition-all md:hidden">
                     <Menu size={18} />
                  </button>
                  <div className="flex bg-[#161616] p-1 rounded-lg border border-[#222] overflow-x-auto no-scrollbar max-w-full">
                     {['Synthetic Model', 'Flatlay Studio', 'Social Post'].map(tab => (
                        <button
                           key={tab}
                           onClick={() => { setActiveTab(tab); setMobileTab('create'); }}
                           className={`px-3 py-1.5 rounded-md text-[10px] font-black uppercase tracking-wider transition-all whitespace-nowrap ${activeTab === tab ? 'bg-[#252525] text-white shadow-sm border border-white/5' : 'text-gray-500 hover:text-gray-300'}`}
                        >
                           {tab}
                        </button>
                     ))}
                  </div>
               </div>
            </header>

            <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
               {/* Configuration Panel - Responsive */}
               <div className={`
                w-full lg:w-[420px] border-r border-[#1F1F1F] flex flex-col p-0 bg-[#0F0F0F] overflow-hidden transition-all duration-300
                ${mobileTab === 'create' ? 'flex flex-1 lg:flex-none' : 'hidden lg:flex'}
             `}>
                  <div className="h-full overflow-y-auto p-5 scrollbar-thin scrollbar-thumb-gray-800 scrollbar-track-transparent">
                     <GenerationForm
                        onJobSubmit={handleJobSubmit}
                        activeTab={activeTab}
                        refModel={refModel}
                        setRefModel={setRefModel}
                     />
                  </div>
               </div>

               {/* Results Panel - Responsive */}
               <div className={`
                flex-1 bg-[#0a0a0a] p-6 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-800 scrollbar-track-transparent
                ${mobileTab === 'results' ? 'flex flex-col' : 'hidden lg:flex flex-col'}
             `}>
                  {jobs.length === 0 ? (
                     <div className="h-full flex flex-col items-center justify-center text-gray-800 space-y-4 select-none">
                        <div className="w-20 h-20 rounded-3xl border-2 border-dashed border-[#222] flex items-center justify-center">
                           <Box size={32} className="text-[#222]" />
                        </div>
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#333]">Ready for Creation</p>
                     </div>
                  ) : (
                     <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 pb-20 lg:pb-0">
                        {jobs.map(job => (
                           <JobCard key={job.jobId} job={job} onUseAsRef={handleUseAsRef} />
                        ))}
                     </div>
                  )}
               </div>

               {/* Mobile View Toggle (Floating Bottom Bar) */}
               <div className="lg:hidden absolute bottom-6 left-1/2 -translate-x-1/2 bg-[#1A1A1A] border border-[#333] p-1 rounded-full flex gap-1 shadow-2xl z-30 ring-1 ring-white/10 backdrop-blur-md">
                  <button
                     onClick={() => setMobileTab('create')}
                     className={`px-5 py-2.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-2 transition-all ${mobileTab === 'create' ? 'bg-violet-600 text-white shadow-lg shadow-violet-900/50' : 'text-gray-500 hover:text-white'}`}
                  >
                     <Sparkles size={14} /> Studio
                  </button>
                  <div className="w-px bg-[#333] my-1" />
                  <button
                     onClick={() => setMobileTab('results')}
                     className={`px-5 py-2.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-2 transition-all ${mobileTab === 'results' ? 'bg-violet-600 text-white shadow-lg shadow-violet-900/50' : 'text-gray-500 hover:text-white'}`}
                  >
                     <Layers size={14} /> Gallery {jobs.length > 0 && <span className="bg-white text-violet-600 px-1.5 rounded-md text-[9px]">{jobs.length}</span>}
                  </button>
               </div>
            </div>
         </main>
      </div>
   );
};

const App = () => {
   const [currentPage, setCurrentPage] = useState('landing');

   useEffect(() => {
      // Check for an initial session
      supabase.auth.getSession().then(({ data: { session } }) => {
         if (session) {
            setCurrentPage('dashboard');
         }
      });

      // Listen for auth changes (e.g. after Google redirect)
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
         if (session) {
            setCurrentPage('dashboard');
         } else if (event === 'SIGNED_OUT') {
            setCurrentPage('landing');
         }
      });

      return () => subscription.unsubscribe();
   }, []);

   const navigate = (page: string) => {
      window.scrollTo(0, 0);
      setCurrentPage(page);
   };

   return (
      <>
         {currentPage === 'landing' && <LandingPage onNavigate={navigate} />}
         {currentPage === 'pricing' && <PricingPage onNavigate={navigate} />}
         {currentPage === 'auth' && <AuthPage onLogin={() => navigate('dashboard')} onNavigate={navigate} />}
         {currentPage === 'dashboard' && <Dashboard />}
      </>
   );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);