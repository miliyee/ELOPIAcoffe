import { create } from 'zustand';
import { API_BASE_URL } from '../config/api';

const API_BASE = API_BASE_URL;

interface LogoStore {
  logoImage: string | null;
  isLoading: boolean;
  setLogoImage: (image: string | null) => void;
  uploadLogo: (file: File) => Promise<void>;
  loadLogo: () => Promise<void>;
}

export const useLogoStore = create<LogoStore>((set, get) => ({
  logoImage: null,
  isLoading: false,

  setLogoImage: (image: string | null) => {
    set({ logoImage: image });
    if (image) {
      localStorage.setItem('elopiaLogo', image);
    }
  },

  uploadLogo: async (file: File) => {
    set({ isLoading: true });
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const imgDataUrl = event.target?.result as string;
        const img = new Image();
        img.onload = async () => {
          // Create canvas to crop the image
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            set({ isLoading: false });
            return;
          }

          canvas.width = img.width;
          canvas.height = img.height;
          ctx.drawImage(img, 0, 0);
          
          const imageData = ctx.getImageData(0, 0, img.width, img.height);
          const data = imageData.data;

          // Find top white space
          let topY = 0;
          for (let y = 0; y < img.height; y++) {
            let hasContent = false;
            for (let x = 0; x < img.width; x++) {
              const idx = (y * img.width + x) * 4;
              const r = data[idx];
              const g = data[idx + 1];
              const b = data[idx + 2];
              const a = data[idx + 3];
              if (a > 200 && !(r > 240 && g > 240 && b > 240)) {
                hasContent = true;
                break;
              }
            }
            if (hasContent) {
              topY = y;
              break;
            }
          }

          // Find bottom white space
          let bottomY = img.height;
          for (let y = img.height - 1; y >= 0; y--) {
            let hasContent = false;
            for (let x = 0; x < img.width; x++) {
              const idx = (y * img.width + x) * 4;
              const r = data[idx];
              const g = data[idx + 1];
              const b = data[idx + 2];
              const a = data[idx + 3];
              if (a > 200 && !(r > 240 && g > 240 && b > 240)) {
                hasContent = true;
                break;
              }
            }
            if (hasContent) {
              bottomY = y + 1;
              break;
            }
          }

          // Create cropped canvas
          const croppedHeight = Math.max(1, bottomY - topY);
          const croppedCanvas = document.createElement('canvas');
          croppedCanvas.width = img.width;
          croppedCanvas.height = croppedHeight;
          const croppedCtx = croppedCanvas.getContext('2d');
          if (!croppedCtx) {
            set({ isLoading: false });
            return;
          }
          
          croppedCtx.drawImage(
            img,
            0, topY,
            img.width, croppedHeight,
            0, 0,
            img.width, croppedHeight
          );

          const croppedImageUrl = croppedCanvas.toDataURL('image/png');
          
          // AGGRESSIVE: Update store immediately
          get().setLogoImage(croppedImageUrl);
          
          // AGGRESSIVE: Save to backend with retry logic
          const saveToBackend = async (retries = 3) => {
            try {
              const response = await fetch(`${API_BASE}/api/system/logo`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: croppedImageUrl,
              });
              
              if (response.ok) {
                console.log('[LOGO STORE] ✅ Logo saved to backend as SYSTEM FILE');
              } else if (retries > 0) {
                console.log('[LOGO STORE] ⚠️ Retrying backend save...');
                await new Promise(r => setTimeout(r, 1000));
                await saveToBackend(retries - 1);
              }
            } catch (err) {
              if (retries > 0) {
                console.log('[LOGO STORE] ⚠️ Retrying backend save...');
                await new Promise(r => setTimeout(r, 1000));
                await saveToBackend(retries - 1);
              } else {
                console.error('[LOGO STORE] ❌ Failed to save to backend after retries');
              }
            }
          };

          await saveToBackend();
          set({ isLoading: false });
          resolve();
        };
        img.src = imgDataUrl;
      };
      reader.readAsDataURL(file);
    });
  },

  loadLogo: async () => {
    set({ isLoading: true });
    
    // ULTRA AGGRESSIVE: Try backend FIRST with retry
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const response = await fetch(`${API_BASE}/api/system/logo`);
        if (response.ok && response.status === 200) {
          const blob = await response.blob();
          if (blob.size > 0) {
            const reader = new FileReader();
            reader.onload = (e) => {
              const dataUrl = e.target?.result as string;
              if (dataUrl && dataUrl.startsWith('data:image/')) {
                set({ logoImage: dataUrl, isLoading: false });
                localStorage.setItem('elopiaLogo', dataUrl);
                console.log('[LOGO STORE] ✅ Loaded SYSTEM LOGO from backend');
              }
            };
            reader.readAsDataURL(blob);
            return;
          }
        }
      } catch (err) {
        if (attempt < 3) {
          console.log(`[LOGO STORE] ⚠️ Backend attempt ${attempt}/3 failed, retrying...`);
          await new Promise(r => setTimeout(r, 500));
        }
      }
    }

    // Fallback to localStorage ONLY if backend fails completely
    const storedLogo = localStorage.getItem('elopiaLogo');
    if (storedLogo && storedLogo.startsWith('data:image/')) {
      set({ logoImage: storedLogo, isLoading: false });
      console.log('[LOGO STORE] ℹ️ Loaded logo from localStorage fallback');
    } else {
      set({ isLoading: false });
      console.log('[LOGO STORE] ⚠️ No system logo found');
    }
  },
}));

// AGGRESSIVE: Auto-load logo on store initialization
console.log('[LOGO STORE] 🚀 Initializing SYSTEM LOGO...');
useLogoStore.getState().loadLogo();