import re

file_path = "HMS-Tracker-UI/src/components/shared/ModernLiquidLoginForm.tsx"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update imports at top
old_import = "import React, { useEffect, useRef } from 'react';"
new_import = "import React, { useEffect, useRef, useState } from 'react';"
assert old_import in content, "old_import not found"
content = content.replace(old_import, new_import, 1)

# 2. In EMBEDDED_HTML: remove the hardcoded popover and key button (from line 647 to line 900)
# Find from `<!-- Bottom-Right Floating Gold Key Button & Wine Water Customizer -->` to `<!-- Bulletproof Cross-Browser`
pattern_html = re.compile(
    r'\n\s*<!-- Bottom-Right Floating Gold Key Button & Wine Water Customizer -->.*?'
    r'(?=\n\s*<!-- Bulletproof Cross-Browser)',
    re.DOTALL
)
match_html = pattern_html.search(content)
assert match_html is not None, "HTML popover block not found"
content = content[:match_html.start()] + "\n" + content[match_html.end():]

# 3. In the script, expose window helpers
old_init_webgl = "applyColorPalette(initialPreset, false);\n      initWebGLWaterEngine();"
new_init_webgl = """applyColorPalette(initialPreset, false);
      initWebGLWaterEngine();

      // Expose helpers for React Popover Controls
      window.__triggerCapillarySplash = triggerCapillarySplash;
      window.__applyCanvasTheme = (themeId) => {
        const t = PRESET_THEMES.find(p => p.id === themeId);
        if (t) applyColorPalette(t, true);
      };
      window.__applyCustomTint = (hex) => {
        applyColorPalette(buildWaterPaletteFromHex(hex), false);
      };
      window.__showCanvasToast = showToast;
      window.__activateArcadeMode = activateArcadeMode;
      window.__setWaterAmbience = (mode) => {
        ambienceMode = mode;
        if (mode !== 'calm') triggerCapillarySplash(0.5, 0.5, 0.95);
      };"""
assert old_init_webgl in content, "old_init_webgl not found"
content = content.replace(old_init_webgl, new_init_webgl, 1)

# 4. In script, clean up cleanupEngine
old_cleanup = """      cleanupEngine = () => {
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        if (arcadeLoopId) cancelAnimationFrame(arcadeLoopId);
        if (audioCtx) {
          try { audioCtx.close(); } catch (_) {}
        }
      };"""
new_cleanup = """      cleanupEngine = () => {
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        if (arcadeLoopId) cancelAnimationFrame(arcadeLoopId);
        if (audioCtx) {
          try { audioCtx.close(); } catch (_) {}
        }
        delete window.__triggerCapillarySplash;
        delete window.__applyCanvasTheme;
        delete window.__applyCustomTint;
        delete window.__showCanvasToast;
        delete window.__activateArcadeMode;
        delete window.__setWaterAmbience;
      };"""
assert old_cleanup in content, "old_cleanup not found"
content = content.replace(old_cleanup, new_cleanup, 1)

# 5. Remove vanilla listeners for floatingKeyBtn & popovers from script
# Let's find the popover listeners block:
pattern_listeners = re.compile(
    r'\s*// Bottom-Right Gold Key Customizer Popover.*?'
    r'(?=\s*// Initialize theme from localStorage)',
    re.DOTALL
)
match_listeners = pattern_listeners.search(content)
assert match_listeners is not None, "match_listeners not found"
content = content[:match_listeners.start()] + "\n\n" + content[match_listeners.end():]

# Also remove the TAB CONTROLS block and profile-card-item click listeners:
pattern_tabs = re.compile(
    r'\s*// =========================================================================\s*'
    r'// TAB CONTROLS: PROFILES VS THEMES.*?'
    r'(?=\s*cleanupEngine =)',
    re.DOTALL
)
match_tabs = pattern_tabs.search(content)
assert match_tabs is not None, "match_tabs not found"
content = content[:match_tabs.start()] + "\n\n" + content[match_tabs.end():]

# Also remove unused getElementById variables for floatingKeyBtn, etc.
old_vars = """      const floatingKeyBtn = document.getElementById('floatingKeyBtn');
      const colorPalettePopover = document.getElementById('colorPalettePopover');
      const closePaletteBtn = document.getElementById('closePaletteBtn');
      const customColorPicker = document.getElementById('customColorPicker');
      const dampingSlider = document.getElementById('dampingSlider');
      const dampingValueLabel = document.getElementById('dampingValueLabel');
      const ambienceLabel = document.getElementById('ambienceLabel');
      const pulseRippleBtn = document.getElementById('pulseRippleBtn');
      const autofillBtn = document.getElementById('autofillBtn');"""
assert old_vars in content, "old_vars not found"
content = content.replace(old_vars, "", 1)

# 6. Now let's define DEMO_PROFILES and the React popover markup in ModernLiquidLoginForm component:
old_render = """  return (
    <div
      ref={containerRef}
      className="w-full min-h-screen flex items-center justify-center p-3 sm:p-6 md:p-8 select-none transition-colors duration-350"
      style={{ minHeight: '100vh', width: '100%' }}
    >
      <style dangerouslySetInnerHTML={{ __html: EMBEDDED_CSS }} />
      <div
        className="w-full flex items-center justify-center"
        dangerouslySetInnerHTML={{ __html: EMBEDDED_HTML }}
      />
    </div>
  );
}"""

react_component_addon = """  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'profiles' | 'themes'>('profiles');
  const [activeTheme, setActiveTheme] = useState<'red' | 'blue' | 'green'>('red');
  const [activeAmbience, setActiveAmbience] = useState<'calm' | 'breeze' | 'rain'>('calm');
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const keyBtnRef = useRef<HTMLButtonElement | null>(null);

  // Close popover when clicking outside
  useEffect(() => {
    if (!isPopoverOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        keyBtnRef.current &&
        !keyBtnRef.current.contains(target)
      ) {
        setIsPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isPopoverOpen]);

  const DEMO_PROFILES = [
    { name: 'Swathi A (Admin)', email: 'swathi@autocratengineers.in', role: 'SUPERUSER', badgeClass: 'bg-purple-900/60 text-purple-200 border-purple-700/50' },
    { name: 'Bala (Admin / HR)', email: 'bala@autocratengineers.in', role: 'SUPERUSER', badgeClass: 'bg-purple-900/60 text-purple-200 border-purple-700/50' },
    { name: 'K AnuRaj (HR)', email: 'anuraj@autocratengineers.in', role: 'HR', badgeClass: 'bg-indigo-900/60 text-indigo-200 border-indigo-700/50' },
    { name: 'Priyadarshini (HR)', email: 'priyadarshini@autocratengineers.in', role: 'HR', badgeClass: 'bg-indigo-900/60 text-indigo-200 border-indigo-700/50' },
    { name: 'Suhas (HR)', email: 'Suhas@autocratengineers.in', role: 'HR', badgeClass: 'bg-indigo-900/60 text-indigo-200 border-indigo-700/50' },
    { name: 'Abhishek Gowda (HOD CNC)', email: 'abhishek@autocratengineers.in', role: 'HOD CNC', badgeClass: 'bg-sky-900/60 text-sky-200 border-sky-700/50' },
    { name: 'Selvadurai (Head of Ops/IT)', email: 'selva@autocratengineers.in', role: 'HEAD OPS/IT', badgeClass: 'bg-sky-900/60 text-sky-200 border-sky-700/50' },
    { name: 'Bharath (HOD Accounts)', email: 'bharath@autocratengineers.in', role: 'HOD ACCTS', badgeClass: 'bg-sky-900/60 text-sky-200 border-sky-700/50' },
    { name: 'Mary Basilica (HOD Logistics)', email: 'mary@autocratengineers.in', role: 'HOD LOGIS', badgeClass: 'bg-sky-900/60 text-sky-200 border-sky-700/50' },
    { name: 'Mervin Ezekiel V (Admin ID 2011)', email: '2011', role: 'ADMIN ID', badgeClass: 'bg-amber-900/60 text-amber-200 border-amber-700/50' },
    { name: 'C G Shashanth (ID 212230027)', email: '212230027', role: 'EMPLOYEE', badgeClass: 'bg-emerald-900/60 text-emerald-200 border-emerald-700/50' },
  ];

  const handleSelectProfile = (profile: typeof DEMO_PROFILES[0]) => {
    const emailInput = document.getElementById('emailInput') as HTMLInputElement | null;
    const passInput = document.getElementById('passwordInput') as HTMLInputElement | null;
    if (emailInput) emailInput.value = profile.email;
    if (passInput) {
      passInput.value = '12345';
      passInput.classList.remove('password-masked');
    }
    props.setLoginForm?.({ email: profile.email, password: '12345' });
    props.setLoginError?.('');

    if (window.__triggerCapillarySplash) {
      window.__triggerCapillarySplash(0.5, 0.5, 1.15);
    }
    if (window.__showCanvasToast) {
      window.__showCanvasToast(`Profile selected: ${profile.name}. Click Sign In to enter!`);
    }
    setIsPopoverOpen(false);
  };

  const handleSwitchTheme = (themeId: 'red' | 'blue' | 'green') => {
    setActiveTheme(themeId);
    if (window.__applyCanvasTheme) {
      window.__applyCanvasTheme(themeId);
    }
  };

  const handleSwitchAmbience = (mode: 'calm' | 'breeze' | 'rain') => {
    setActiveAmbience(mode);
    if (window.__setWaterAmbience) {
      window.__setWaterAmbience(mode);
    }
  };

  return (
    <div
      ref={containerRef}
      className="w-full min-h-screen flex items-center justify-center p-3 sm:p-6 md:p-8 select-none transition-colors duration-350 relative"
      style={{ minHeight: '100vh', width: '100%' }}
    >
      <style dangerouslySetInnerHTML={{ __html: EMBEDDED_CSS }} />
      <div
        className="w-full flex items-center justify-center"
        dangerouslySetInnerHTML={{ __html: EMBEDDED_HTML }}
      />

      {/* Floating Key Trigger & Profiles / Themes Center (React Managed) */}
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[100] flex flex-col items-end">
        {/* Animated Popover */}
        {isPopoverOpen && (
          <div
            ref={popoverRef}
            className="mb-3 w-80 max-h-[min(520px,calc(100vh-100px))] flex flex-col rounded-2xl p-4 shadow-2xl border backdrop-blur-2xl bg-[#140c10]/95 border-[#2d1c24] text-rose-50 [.theme-light_&]:bg-white/95 [.theme-light_&]:border-[#e4d8dd] [.theme-light_&]:text-stone-800 transition-all duration-200"
            style={{
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6), 0 0 30px var(--accent-glow, rgba(190, 18, 60, 0.15))'
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/10 [.theme-light_&]:border-black/10">
              <div>
                <h3 className="text-xs font-bold tracking-tight">Roles & Theme Center</h3>
                <p className="text-[10px] opacity-65">Switch profile or customize water theme</p>
              </div>
              <button
                type="button"
                onClick={() => setIsPopoverOpen(false)}
                className="opacity-60 hover:opacity-100 p-1 rounded-lg transition-opacity hover:bg-white/10 [.theme-light_&]:hover:bg-black/5"
                aria-label="Close"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Tab Switcher */}
            <div className="flex items-center gap-1.5 p-1 rounded-full mb-3 border border-white/10 [.theme-light_&]:border-black/10 bg-black/30 [.theme-light_&]:bg-black/5">
              <button
                type="button"
                onClick={() => setActiveTab('profiles')}
                className={`popover-tab flex-1 flex items-center justify-center gap-1.5 ${activeTab === 'profiles' ? 'active' : ''}`}
              >
                <svg className="w-3.5 h-3.5 text-amber-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="7.5" cy="15.5" r="4.5" />
                  <path d="m21 2-9.6 9.6" />
                  <path d="m15.5 7.5 3 3L22 7l-3-3" />
                </svg>
                <span>Profiles</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('themes')}
                className={`popover-tab flex-1 flex items-center justify-center gap-1.5 ${activeTab === 'themes' ? 'active' : ''}`}
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
                  <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
                  <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
                  <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
                  <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
                </svg>
                <span>Themes</span>
              </button>
            </div>

            {/* TAB 1: PROFILES VIEW */}
            {activeTab === 'profiles' ? (
              <div className="flex flex-col gap-1.5 overflow-y-auto pr-1 flex-1 max-h-[360px]">
                <div className="flex items-center justify-between pb-1 text-[10px] font-semibold text-white/50 [.theme-light_&]:text-black/50">
                  <span>SELECT PROFILE TO AUTOFILL</span>
                  <span className="font-mono text-amber-400">11 ROLES</span>
                </div>
                {DEMO_PROFILES.map((p) => (
                  <button
                    key={p.email}
                    type="button"
                    onClick={() => handleSelectProfile(p)}
                    className="profile-card-item text-left w-full group"
                  >
                    <div>
                      <div className="font-semibold text-[11px] text-white/90 group-hover:text-white [.theme-light_&]:text-stone-800">
                        {p.name}
                      </div>
                      <div className="text-[9px] opacity-60 font-mono">
                        {p.email.includes('@') ? p.email : `Employee ID: ${p.email}`}
                      </div>
                    </div>
                    <span className={`font-mono text-[8px] px-1.5 py-0.5 rounded font-bold border ${p.badgeClass}`}>
                      {p.role}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              /* TAB 2: THEMES VIEW */
              <div className="flex flex-col gap-3 overflow-y-auto pr-1 flex-1 max-h-[360px]">
                {/* Preset Themes */}
                <div>
                  <div className="flex items-center justify-between text-[11px] font-medium mb-1.5 opacity-80">
                    <span>Cheat-Code Palettes</span>
                    <span className="text-[10px] font-semibold text-rose-300 [.theme-light_&]:text-rose-700 capitalize">
                      {activeTheme === 'red' ? 'Velvet Wine Red' : activeTheme === 'blue' ? 'Royal Cobalt Blue' : 'Imperial Emerald'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSwitchTheme('red')}
                      className={`flex-1 py-1.5 rounded-lg text-[10px] font-semibold border transition-all ${
                        activeTheme === 'red'
                          ? 'border-rose-400 bg-rose-950/80 text-white shadow-[0_0_12px_rgba(225,29,72,0.4)]'
                          : 'border-white/10 bg-white/5 opacity-70 hover:opacity-100'
                      }`}
                    >
                      🍷 Velvet Red
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchTheme('blue')}
                      className={`flex-1 py-1.5 rounded-lg text-[10px] font-semibold border transition-all ${
                        activeTheme === 'blue'
                          ? 'border-sky-400 bg-sky-950/80 text-white shadow-[0_0_12px_rgba(14,165,233,0.4)]'
                          : 'border-white/10 bg-white/5 opacity-70 hover:opacity-100'
                      }`}
                    >
                      🌊 Cobalt Blue
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchTheme('green')}
                      className={`flex-1 py-1.5 rounded-lg text-[10px] font-semibold border transition-all ${
                        activeTheme === 'green'
                          ? 'border-emerald-400 bg-emerald-950/80 text-white shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                          : 'border-white/10 bg-white/5 opacity-70 hover:opacity-100'
                      }`}
                    >
                      🍃 Emerald
                    </button>
                  </div>
                </div>

                {/* Custom Liquid Tint */}
                <div className="pt-2 border-t border-white/10 [.theme-light_&]:border-black/10">
                  <label className="flex items-center justify-between text-[11px] font-medium mb-1.5 opacity-80">
                    <span>Custom Liquid Tint</span>
                    <span className="font-mono text-[10px] text-rose-300">Picker</span>
                  </label>
                  <input
                    type="color"
                    defaultValue="#be123c"
                    onChange={(e) => window.__applyCustomTint?.(e.target.value)}
                    className="w-full h-8 rounded-lg cursor-pointer bg-transparent border border-white/10 [.theme-light_&]:border-black/10"
                  />
                </div>

                {/* Surface Ambience */}
                <div className="pt-2 border-t border-white/10 [.theme-light_&]:border-black/10">
                  <div className="flex items-center justify-between text-[11px] font-medium mb-1.5 opacity-80">
                    <span>Surface Ambience</span>
                    <span className="text-[10px] opacity-70 capitalize">{activeAmbience}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['calm', 'breeze', 'rain'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => handleSwitchAmbience(m)}
                        className={`text-[10.5px] font-semibold py-1.5 px-2 rounded-lg border transition-all ${
                          activeAmbience === m
                            ? 'border-amber-400/80 bg-amber-400/20 text-white'
                            : 'border-white/10 bg-white/5 opacity-60 hover:opacity-100'
                        }`}
                      >
                        {m === 'calm' ? 'Still' : m === 'breeze' ? 'Breeze' : 'Rain'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Arcade & Cheats */}
                <div className="pt-2 border-t border-white/10 [.theme-light_&]:border-black/10">
                  <div className="text-[10.5px] font-medium mb-1.5 opacity-80">
                    Arcade & Cheat Modes
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                    <button
                      type="button"
                      onClick={() => window.__activateArcadeMode?.('pacman')}
                      className="px-2 py-1 rounded bg-amber-950/70 border border-amber-700/60 text-amber-300 hover:bg-amber-900 transition-colors"
                    >
                      🕹️ PAC-MAN (pac123)
                    </button>
                    <button
                      type="button"
                      onClick={() => window.__activateArcadeMode?.('dino')}
                      className="px-2 py-1 rounded bg-stone-800 border border-stone-600 text-stone-200 hover:bg-stone-700 transition-colors"
                    >
                      🦖 Dino Runner (dino123)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        window.__triggerCapillarySplash?.(0.5, 0.5, 1.3);
                        window.__showCanvasToast?.('Raindrop dropped onto liquid mirror');
                      }}
                      className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-white transition-colors"
                    >
                      💧 Drop Raindrop
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Circular Gold Key Trigger Button */}
        <button
          ref={keyBtnRef}
          type="button"
          onClick={() => setIsPopoverOpen((prev) => !prev)}
          id="floatingKeyBtn"
          aria-label="Open Profiles & Theme Customizer"
          title="Switch Company Profiles or Customize Themes"
          className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer bg-[#151013] border border-[#2c2026] hover:border-[#d4af37]/60 shadow-[0_8px_24px_rgba(0,0,0,0.55)] hover:scale-110 active:scale-95 transition-all focus:outline-none"
        >
          <svg
            className="w-4 h-4 text-[#d4a024] pointer-events-none transition-transform duration-200"
            style={{ transform: isPopoverOpen ? 'rotate(45deg)' : 'none' }}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="7.5" cy="15.5" r="4.5" />
            <path d="m21 2-9.6 9.6" />
            <path d="m15.5 7.5 3 3L22 7l-3-3" />
          </svg>
        </button>
      </div>
    </div>
  );
}"""

assert old_render in content, "old_render not found"
content = content.replace(old_render, react_component_addon, 1)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated ModernLiquidLoginForm.tsx successfully!")
