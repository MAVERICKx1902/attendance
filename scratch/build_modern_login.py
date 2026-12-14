import os

html_path = r'c:\Users\Mervin\Downloads\autocrat_engineers_attendo_login.html'
out_path = r'D:\attendance\attendance_copy\attendance\attendance\HMS-Tracker-UI\src\components\shared\ModernLiquidLoginForm.tsx'

with open(html_path, 'r', encoding='utf-8') as f:
    text = f.read()

# Extract CSS
style_start = text.find('<style>') + 7
style_end = text.find('</style>')
css_content = text[style_start:style_end].strip()

# Extract Body DOM
body_start = text.find('<body')
body_tag_end = text.find('>', body_start) + 1
script_start = text.rfind('<script>')
body_html = text[body_tag_end:script_start].strip()

# Extract Script
script_start_idx = script_start + 8
script_end_idx = text.rfind('</script>')
script_content = text[script_start_idx:script_end_idx].strip()

# Strip outer IIFE if present
if script_content.startswith('(function () {') and script_content.endswith('})();'):
    script_content = script_content[len('(function () {'):-len('})();')].strip()

# Replace window.load with direct boot
old_boot = """      // Initialize Default Wine Red Palette & Boot WebGL Optical Water Simulation on Window Load
      applyColorPalette(PRESET_THEMES[0], false);
      window.addEventListener('load', () => {
        initWebGLWaterEngine();
      });"""

new_boot = """      // Initialize theme from localStorage ('red', 'blue', 'green')
      const savedThemeId = localStorage.getItem('attendo-color-theme');
      let initialPreset = PRESET_THEMES[0];
      if (savedThemeId === 'blue') initialPreset = PRESET_THEMES[1];
      else if (savedThemeId === 'green') initialPreset = PRESET_THEMES[2];

      applyColorPalette(initialPreset, false);
      initWebGLWaterEngine();"""

if old_boot in script_content:
    script_content = script_content.replace(old_boot, new_boot)
    print('Replaced window.load boot successfully!')
else:
    print('Searching alternative boot pattern...')
    script_content = script_content.replace("window.addEventListener('load', () => {", "(() => {")

# Enhance applyColorPalette for blue & green
old_apply_end = """        document.getElementById('toastDot').style.backgroundColor = palette.accentLight;

        if (announce) {
          triggerCapillarySplash(0.5, 0.5, 1.2);
          showToast(`Theme switched to ${palette.name}`);
        }
      }"""

new_apply_end = """        document.getElementById('toastDot').style.backgroundColor = palette.accentLight;

        // Dynamic Blue & Green theme enhancements
        const pName = document.getElementById('activePaletteName');
        if (pName) pName.style.color = palette.accentLight;
        const dSlider = document.getElementById('dampingSlider');
        if (dSlider) dSlider.style.accentColor = palette.accentLight;
        const aFill = document.getElementById('autofillBtn');
        if (aFill) aFill.style.backgroundColor = palette.hex;
        const pRip = document.getElementById('pulseRippleBtn');
        if (pRip) {
          pRip.style.backgroundColor = palette.accentDark;
          pRip.style.borderColor = palette.accentLight + '55';
        }
        const cPicker = document.getElementById('customColorPicker');
        if (cPicker) cPicker.style.borderColor = palette.accentLight + '60';

        // Update active ambience button styling
        const curAmbience = document.querySelector('.ambience-btn.active');
        if (curAmbience) {
          curAmbience.style.borderColor = palette.accentLight;
          curAmbience.style.backgroundColor = palette.hex;
          curAmbience.style.color = '#ffffff';
        }

        if (palette.id) {
          localStorage.setItem('attendo-color-theme', palette.id);
        }

        if (announce) {
          triggerCapillarySplash(0.5, 0.5, 1.2);
          showToast(`Theme switched to ${palette.name}`);
        }
      }"""

if old_apply_end in script_content:
    script_content = script_content.replace(old_apply_end, new_apply_end)
    print('Enhanced applyColorPalette for blue/green successfully!')
else:
    print('Warning: old_apply_end pattern not found')

# Enhance ambience buttons for blue/green
old_ambience_click = """          btn.classList.add('active', 'border-rose-500/60', 'bg-rose-900/80', 'text-white', '[.theme-light_&]:bg-rose-800', '[.theme-light_&]:text-white', '[.theme-light_&]:border-rose-800');
          btn.classList.remove('border-rose-900/50', 'bg-rose-950/40', 'text-rose-200/75', '[.theme-light_&]:bg-stone-100', '[.theme-light_&]:text-stone-600', '[.theme-light_&]:border-stone-200');"""

new_ambience_click = """          btn.classList.add('active');
          btn.style.borderColor = currentThemeColors.accentLight;
          btn.style.backgroundColor = currentThemeColors.hex;
          btn.style.color = '#ffffff';"""

if old_ambience_click in script_content:
    script_content = script_content.replace(old_ambience_click, new_ambience_click)
    print('Enhanced ambience buttons for blue/green successfully!')

# Escape template literals for embedding safely
safe_body_html = body_html.replace('\\', '\\\\').replace('`', '\\`').replace('${', '\\${')
safe_css_content = css_content.replace('\\', '\\\\').replace('`', '\\`').replace('${', '\\${')

parts = [
    "// @ts-nocheck\n",
    "import React, { useEffect, useRef } from 'react';\n\n",
    "export interface ModernLiquidLoginFormProps {\n",
    "  loginForm?: { email: string; password: string };\n",
    "  setLoginForm?: React.Dispatch<React.SetStateAction<{ email: string; password: string }>>;\n",
    "  loginError?: string;\n",
    "  setLoginError?: React.Dispatch<React.SetStateAction<string>>;\n",
    "  handleLogin?: () => void;\n",
    "  showPassword?: boolean;\n",
    "  setShowPassword?: React.Dispatch<React.SetStateAction<boolean>>;\n",
    "  isDark?: boolean;\n",
    "  toggleTheme?: (val: boolean, origin?: { x: number; y: number }) => void;\n",
    "  showToast?: (msg: any, type?: string) => void;\n",
    "}\n\n",
    "const EMBEDDED_CSS = `\n" + safe_css_content + "\n`;\n\n",
    "const EMBEDDED_HTML = `\n" + safe_body_html + "\n`;\n\n",
    "export function ModernLiquidLoginForm(props: ModernLiquidLoginFormProps) {\n",
    "  const containerRef = useRef<HTMLDivElement | null>(null);\n\n",
    "  useEffect(() => {\n",
    "    let cleanupEngine: (() => void) | null = null;\n\n",
    "    try {\n",
    script_content + "\n\n",
    "      cleanupEngine = () => {\n",
    "        if (animationFrameId) cancelAnimationFrame(animationFrameId);\n",
    "        if (arcadeLoopId) cancelAnimationFrame(arcadeLoopId);\n",
    "        if (audioCtx) {\n",
    "          try { audioCtx.close(); } catch (_) {}\n",
    "        }\n",
    "      };\n",
    "    } catch (err) {\n",
    "      console.error('Canvas Login Engine initialization error:', err);\n",
    "    }\n\n",
    "    return () => {\n",
    "      if (cleanupEngine) cleanupEngine();\n",
    "    };\n",
    "  }, []);\n\n",
    "  return (\n",
    "    <div\n",
    "      ref={containerRef}\n",
    "      className=\"w-full min-h-screen flex items-center justify-center p-3 sm:p-6 md:p-8 select-none transition-colors duration-350\"\n",
    "      style={{ minHeight: '100vh', width: '100%' }}\n",
    "    >\n",
    "      <style dangerouslySetInnerHTML={{ __html: EMBEDDED_CSS }} />\n",
    "      <div\n",
    "        className=\"w-full flex items-center justify-center\"\n",
    "        dangerouslySetInnerHTML={{ __html: EMBEDDED_HTML }}\n",
    "      />\n",
    "    </div>\n",
    "  );\n",
    "}\n"
]

with open(out_path, 'w', encoding='utf-8') as f:
    f.write(''.join(parts))

print('Generated ModernLiquidLoginForm.tsx successfully! File size:', os.path.getsize(out_path), 'bytes')
