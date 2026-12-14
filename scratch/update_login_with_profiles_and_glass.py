import os

html_path = r'c:\Users\Mervin\Downloads\autocrat_engineers_attendo_login.html'
out_path = r'D:\attendance\attendance_copy\attendance\attendance\HMS-Tracker-UI\src\components\shared\ModernLiquidLoginForm.tsx'

with open(html_path, 'r', encoding='utf-8') as f:
    text = f.read()

# Extract CSS
style_start = text.find('<style>') + 7
style_end = text.find('</style>')
css_content = text[style_start:style_end].strip()

# New Glass Pill Sign-In Button CSS + Specular Meniscus Reflection + Shimmer
glass_btn_css = """
    /* =========================================================================
       ULTRA-SMOOTH OPTICAL GLASS PILL SIGN-IN BUTTON
       ========================================================================= */
    .signin-btn {
      position: relative;
      height: 48px;
      border-radius: 9999px;
      font-size: 13.5px;
      font-weight: 600;
      letter-spacing: 0.025em;
      color: #ffffff;
      cursor: pointer;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      backdrop-filter: blur(20px) saturate(190%);
      -webkit-backdrop-filter: blur(20px) saturate(190%);
      transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1),
                  box-shadow 0.35s cubic-bezier(0.16, 1, 0.3, 1),
                  background 0.35s ease,
                  border-color 0.35s ease,
                  opacity 0.25s ease;
      will-change: transform, box-shadow;
    }

    /* Top Optical Specular Sheen (Curved Glass Reflection) */
    .signin-btn::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 50%;
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.42) 0%, rgba(255, 255, 255, 0.08) 80%, transparent 100%);
      border-radius: 9999px 9999px 60px 60px;
      pointer-events: none;
      transition: opacity 0.35s ease;
    }

    /* Shimmering Dynamic Light Beam across the glass surface */
    .signin-btn::after {
      content: '';
      position: absolute;
      top: -50%;
      bottom: -50%;
      left: -60%;
      width: 45%;
      background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.38) 50%, transparent 100%);
      transform: skewX(-25deg);
      transition: transform 0.85s cubic-bezier(0.16, 1, 0.3, 1);
      pointer-events: none;
    }

    .signin-btn:hover::after {
      transform: translateX(380%) skewX(-25deg);
    }

    /* Dark Mode Glass Pill */
    body.theme-dark .signin-btn {
      background: linear-gradient(135deg, rgba(var(--accent-rgb, 190, 18, 60), 0.45) 0%, rgba(var(--accent-rgb, 190, 18, 60), 0.18) 100%), var(--accent-dark);
      border: 1px solid var(--accent-border);
      box-shadow:
        0 10px 32px -4px var(--accent-glow),
        0 2px 8px rgba(0, 0, 0, 0.45),
        inset 0 1px 1.5px rgba(255, 255, 255, 0.45),
        inset 0 -1px 2px rgba(0, 0, 0, 0.35);
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.5);
    }

    body.theme-dark .signin-btn:hover {
      background: linear-gradient(135deg, rgba(var(--accent-rgb, 190, 18, 60), 0.65) 0%, rgba(var(--accent-rgb, 190, 18, 60), 0.32) 100%), var(--accent-dark);
      border-color: var(--accent-light);
      box-shadow:
        0 16px 44px -2px var(--accent-glow),
        0 0 24px var(--accent-light),
        inset 0 1.5px 2px rgba(255, 255, 255, 0.65),
        inset 0 -1px 3px rgba(0, 0, 0, 0.4);
      transform: translateY(-2px) scale(1.012);
    }

    /* Light Mode Glass Pill */
    body.theme-light .signin-btn {
      background: linear-gradient(135deg, rgba(var(--accent-rgb, 190, 18, 60), 0.90) 0%, rgba(var(--accent-rgb, 190, 18, 60), 0.72) 100%);
      border: 1px solid var(--accent-border);
      box-shadow:
        0 12px 30px -4px var(--accent-shadow-light),
        0 4px 12px rgba(15, 10, 20, 0.16),
        inset 0 1px 1.5px rgba(255, 255, 255, 0.55),
        inset 0 -1px 2px rgba(0, 0, 0, 0.2);
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
    }

    body.theme-light .signin-btn:hover {
      background: linear-gradient(135deg, rgba(var(--accent-rgb, 190, 18, 60), 1.0) 0%, rgba(var(--accent-rgb, 190, 18, 60), 0.85) 100%);
      border-color: var(--accent-light);
      box-shadow:
        0 18px 40px -3px var(--accent-shadow-light),
        0 6px 18px var(--accent-glow),
        inset 0 1.5px 2px rgba(255, 255, 255, 0.75),
        inset 0 -1px 3px rgba(0, 0, 0, 0.25);
      transform: translateY(-2px) scale(1.012);
    }

    .signin-btn:active {
      transform: translateY(1px) scale(0.985);
      box-shadow:
        0 4px 14px -2px var(--accent-glow),
        inset 0 1px 2px rgba(0, 0, 0, 0.35);
    }

    /* Popover Tab Buttons */
    .popover-tab {
      padding: 6px 12px;
      font-size: 11px;
      font-weight: 600;
      border-radius: 9999px;
      transition: all 0.2s ease;
      cursor: pointer;
    }
    .popover-tab.active {
      background: var(--accent-primary);
      color: #ffffff;
      box-shadow: 0 2px 10px var(--accent-glow);
    }
    .popover-tab:not(.active) {
      color: rgba(255, 255, 255, 0.6);
      background: transparent;
    }
    .popover-tab:not(.active):hover {
      color: #ffffff;
      background: rgba(255, 255, 255, 0.08);
    }
    body.theme-light .popover-tab:not(.active) {
      color: rgba(0, 0, 0, 0.6);
    }
    body.theme-light .popover-tab:not(.active):hover {
      color: #000000;
      background: rgba(0, 0, 0, 0.05);
    }

    /* Profile Item Card */
    .profile-card-item {
      padding: 8px 10px;
      border-radius: 12px;
      border: 1px solid rgba(255, 255, 255, 0.06);
      background: rgba(255, 255, 255, 0.03);
      cursor: pointer;
      transition: all 0.18s ease;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .profile-card-item:hover {
      border-color: var(--accent-light);
      background: rgba(var(--accent-rgb, 190, 18, 60), 0.12);
      transform: translateX(2px);
    }
    body.theme-light .profile-card-item {
      border-color: rgba(0, 0, 0, 0.08);
      background: rgba(0, 0, 0, 0.02);
    }
    body.theme-light .profile-card-item:hover {
      border-color: var(--accent-primary);
      background: rgba(var(--accent-rgb, 190, 18, 60), 0.06);
    }
"""

# Replace old signin-btn CSS with new glass pill CSS
old_signin_css_marker = "/* Sign In Button (Exact Geometry Preserved Across All Themes) */"
if old_signin_css_marker in css_content:
    idx = css_content.find(old_signin_css_marker)
    idx_end = css_content.find(".forgot-link {", idx)
    css_content = css_content[:idx] + glass_btn_css + "\n\n    " + css_content[idx_end:]
else:
    css_content += "\n" + glass_btn_css

# Extract Body DOM
body_start = text.find('<body')
body_tag_end = text.find('>', body_start) + 1
script_start = text.rfind('<script>')
body_html = text[body_tag_end:script_start].strip()

# Profile list HTML
profiles_html = """
      <!-- Popover Tabs: Profiles vs Theme & Water -->
      <div class="flex items-center gap-1.5 p-1 rounded-full mb-3 border border-white/10 [.theme-light_&]:border-black/10 bg-black/30 [.theme-light_&]:bg-black/5">
        <button type="button" id="tabProfilesBtn" class="popover-tab active flex-1 flex items-center justify-center gap-1.5">
          <svg class="w-3.5 h-3.5 text-amber-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="7.5" cy="15.5" r="4.5" />
            <path d="m21 2-9.6 9.6" />
            <path d="m15.5 7.5 3 3L22 7l-3-3" />
          </svg>
          <span>Profiles</span>
        </button>
        <button type="button" id="tabThemesBtn" class="popover-tab flex-1 flex items-center justify-center gap-1.5">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
            <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
            <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
            <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
            <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
          </svg>
          <span>Themes</span>
        </button>
      </div>

      <!-- VIEW 1: Profiles List -->
      <div id="profilesView" class="flex flex-col gap-1.5 max-h-[380px] overflow-y-auto pr-1">
        <div class="flex items-center justify-between pb-1.5 mb-1 border-b border-white/10 [.theme-light_&]:border-black/10">
          <span class="text-[10.5px] font-bold tracking-wide uppercase opacity-75">Click to select role</span>
          <span class="text-[9px] font-mono px-1.5 py-0.5 rounded font-semibold bg-amber-400/20 text-amber-300">DEMO ROLES</span>
        </div>

        <button type="button" data-email="swathi@autocratengineers.in" data-pass="12345" data-name="Swathi A (Admin)" class="profile-card-item text-left w-full">
          <div>
            <div class="font-semibold text-[11px] text-purple-300 [.theme-light_&]:text-purple-800">Swathi A (Admin)</div>
            <div class="text-[9px] opacity-60 font-mono">swathi@autocratengineers.in</div>
          </div>
          <span class="font-mono text-[8px] bg-purple-900/60 text-purple-200 border border-purple-700/50 px-1.5 py-0.5 rounded font-bold">SUPERUSER</span>
        </button>

        <button type="button" data-email="bala@autocratengineers.in" data-pass="12345" data-name="Bala (Admin/HR)" class="profile-card-item text-left w-full">
          <div>
            <div class="font-semibold text-[11px] text-purple-300 [.theme-light_&]:text-purple-800">Bala (Admin / HR)</div>
            <div class="text-[9px] opacity-60 font-mono">bala@autocratengineers.in</div>
          </div>
          <span class="font-mono text-[8px] bg-purple-900/60 text-purple-200 border border-purple-700/50 px-1.5 py-0.5 rounded font-bold">SUPERUSER</span>
        </button>

        <button type="button" data-email="anuraj@autocratengineers.in" data-pass="12345" data-name="K AnuRaj (HR)" class="profile-card-item text-left w-full">
          <div>
            <div class="font-semibold text-[11px] text-indigo-300 [.theme-light_&]:text-indigo-800">K AnuRaj (HR)</div>
            <div class="text-[9px] opacity-60 font-mono">anuraj@autocratengineers.in</div>
          </div>
          <span class="font-mono text-[8px] bg-indigo-900/60 text-indigo-200 border border-indigo-700/50 px-1.5 py-0.5 rounded font-bold">HR</span>
        </button>

        <button type="button" data-email="priyadarshini@autocratengineers.in" data-pass="12345" data-name="Priyadarshini (HR)" class="profile-card-item text-left w-full">
          <div>
            <div class="font-semibold text-[11px] text-indigo-300 [.theme-light_&]:text-indigo-800">Priyadarshini (HR)</div>
            <div class="text-[9px] opacity-60 font-mono">priyadarshini@autocrat...</div>
          </div>
          <span class="font-mono text-[8px] bg-indigo-900/60 text-indigo-200 border border-indigo-700/50 px-1.5 py-0.5 rounded font-bold">HR</span>
        </button>

        <button type="button" data-email="Suhas@autocratengineers.in" data-pass="12345" data-name="Suhas (HR)" class="profile-card-item text-left w-full">
          <div>
            <div class="font-semibold text-[11px] text-indigo-300 [.theme-light_&]:text-indigo-800">Suhas (HR)</div>
            <div class="text-[9px] opacity-60 font-mono">Suhas@autocratengineers.in</div>
          </div>
          <span class="font-mono text-[8px] bg-indigo-900/60 text-indigo-200 border border-indigo-700/50 px-1.5 py-0.5 rounded font-bold">HR</span>
        </button>

        <button type="button" data-email="abhishek@autocratengineers.in" data-pass="12345" data-name="Abhishek Gowda (HOD CNC)" class="profile-card-item text-left w-full">
          <div>
            <div class="font-semibold text-[11px] text-sky-300 [.theme-light_&]:text-sky-800">Abhishek (HOD CNC)</div>
            <div class="text-[9px] opacity-60 font-mono">abhishek@autocratengineers.in</div>
          </div>
          <span class="font-mono text-[8px] bg-sky-900/60 text-sky-200 border border-sky-700/50 px-1.5 py-0.5 rounded font-bold">HOD CNC</span>
        </button>

        <button type="button" data-email="selva@autocratengineers.in" data-pass="12345" data-name="Selvadurai (Head of Ops)" class="profile-card-item text-left w-full">
          <div>
            <div class="font-semibold text-[11px] text-sky-300 [.theme-light_&]:text-sky-800">Selva (Head of Ops/IT)</div>
            <div class="text-[9px] opacity-60 font-mono">selva@autocratengineers.in</div>
          </div>
          <span class="font-mono text-[8px] bg-sky-900/60 text-sky-200 border border-sky-700/50 px-1.5 py-0.5 rounded font-bold">HEAD OPS/IT</span>
        </button>

        <button type="button" data-email="bharath@autocratengineers.in" data-pass="12345" data-name="Bharath (HOD Accounts)" class="profile-card-item text-left w-full">
          <div>
            <div class="font-semibold text-[11px] text-sky-300 [.theme-light_&]:text-sky-800">Bharath (HOD Accounts)</div>
            <div class="text-[9px] opacity-60 font-mono">bharath@autocratengineers.in</div>
          </div>
          <span class="font-mono text-[8px] bg-sky-900/60 text-sky-200 border border-sky-700/50 px-1.5 py-0.5 rounded font-bold">HOD ACCTS</span>
        </button>

        <button type="button" data-email="mary@autocratengineers.in" data-pass="12345" data-name="Mary Basilica (HOD Logistics)" class="profile-card-item text-left w-full">
          <div>
            <div class="font-semibold text-[11px] text-sky-300 [.theme-light_&]:text-sky-800">Mary (HOD Logistics)</div>
            <div class="text-[9px] opacity-60 font-mono">mary@autocratengineers.in</div>
          </div>
          <span class="font-mono text-[8px] bg-sky-900/60 text-sky-200 border border-sky-700/50 px-1.5 py-0.5 rounded font-bold">HOD LOGIS</span>
        </button>

        <button type="button" data-email="2011" data-pass="12345" data-name="Mervin Ezekiel V (Admin ID 2011)" class="profile-card-item text-left w-full">
          <div>
            <div class="font-semibold text-[11px] text-amber-300 [.theme-light_&]:text-amber-800">Mervin (Admin, ID: 2011)</div>
            <div class="text-[9px] opacity-60 font-mono">Employee ID: 2011</div>
          </div>
          <span class="font-mono text-[8px] bg-amber-900/60 text-amber-200 border border-amber-700/50 px-1.5 py-0.5 rounded font-bold">ADMIN ID</span>
        </button>

        <button type="button" data-email="212230027" data-pass="12345" data-name="C G Shashanth (ID 212230027)" class="profile-card-item text-left w-full">
          <div>
            <div class="font-semibold text-[11px] text-emerald-300 [.theme-light_&]:text-emerald-800">C G Shashanth (ID: 212230027)</div>
            <div class="text-[9px] opacity-60 font-mono">Employee ID: 212230027</div>
          </div>
          <span class="font-mono text-[8px] bg-emerald-900/60 text-emerald-200 border border-emerald-700/50 px-1.5 py-0.5 rounded font-bold">EMPLOYEE</span>
        </button>
      </div>

      <!-- VIEW 2: Themes & Water Controls -->
      <div id="themesView" class="hidden flex flex-col">
"""

# Replace the inner part of popover in body_html
popover_header_marker = """      <div class="flex items-center justify-between mb-3">
        <div>
          <h3 class="text-xs font-semibold tracking-tight">Liquid & Arcade Customizer</h3>
          <p class="text-[10.5px] text-rose-200/60 [.theme-light_&]:text-stone-500">Move cursor for wake, click to splash</p>
        </div>
        <button
          type="button"
          id="closePaletteBtn"
          aria-label="Close Customizer"
          class="text-rose-200/60 hover:text-white [.theme-light_&]:text-stone-400 [.theme-light_&]:hover:text-stone-700 p-1 rounded-lg"
        >
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>"""

new_popover_header = """      <div class="flex items-center justify-between mb-2.5">
        <div>
          <h3 class="text-xs font-semibold tracking-tight">Roles & Theme Center</h3>
          <p class="text-[10px] opacity-65">Switch profile or customize water theme</p>
        </div>
        <button
          type="button"
          id="closePaletteBtn"
          aria-label="Close"
          class="opacity-60 hover:opacity-100 p-1 rounded-lg transition-opacity"
        >
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>"""

if popover_header_marker in body_html:
    body_html = body_html.replace(popover_header_marker, new_popover_header + "\n" + profiles_html)
    end_marker = "<!-- Circular Gold Key Trigger Button -->"
    idx_end = body_html.find(end_marker)
    last_div_idx = body_html.rfind("</div>", 0, idx_end)
    body_html = body_html[:last_div_idx] + "</div>\n    " + body_html[last_div_idx:]

# Extract and enhance script
script_start_idx = script_start + 8
script_end_idx = text.rfind('</script>')
script_content = text[script_start_idx:script_end_idx].strip()
if script_content.startswith('(function () {') and script_content.endswith('})();'):
    script_content = script_content[len('(function () {'):-len('})();')].strip()

# Replace window.load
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
else:
    script_content = script_content.replace("window.addEventListener('load', () => {", "(() => {")

# Enhance applyColorPalette to set --accent-rgb for the glass button
old_apply_rgb = "root.style.setProperty('--accent-shadow-light', `rgba(${Math.round(r255 * 0.48)}, ${Math.round(g255 * 0.48)}, ${Math.round(b255 * 0.48)}, 0.40)`);"
new_apply_rgb = old_apply_rgb + "\n        root.style.setProperty('--accent-rgb', `${r255}, ${g255}, ${b255}`);"
script_content = script_content.replace(old_apply_rgb, new_apply_rgb)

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

# Enhance ambience buttons for blue/green
old_ambience_click = """          btn.classList.add('active', 'border-rose-500/60', 'bg-rose-900/80', 'text-white', '[.theme-light_&]:bg-rose-800', '[.theme-light_&]:text-white', '[.theme-light_&]:border-rose-800');
          btn.classList.remove('border-rose-900/50', 'bg-rose-950/40', 'text-rose-200/75', '[.theme-light_&]:bg-stone-100', '[.theme-light_&]:text-stone-600', '[.theme-light_&]:border-stone-200');"""

new_ambience_click = """          btn.classList.add('active');
          btn.style.borderColor = currentThemeColors.accentLight;
          btn.style.backgroundColor = currentThemeColors.hex;
          btn.style.color = '#ffffff';"""

if old_ambience_click in script_content:
    script_content = script_content.replace(old_ambience_click, new_ambience_click)

# REPLACE SIGN-IN FORM SUBMISSION WITH REAL FUNCTIONALITY
old_form_submit = """      // Sign In Form Submission
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = emailInput.value.trim() || 'workmail@gmail.com';
        if (!activeArcadeGame) {
          triggerCapillarySplash(0.5, 0.5, 1.25);
        }
        showToast(`Welcome back to Attendo, ${email}`);
      });"""

new_form_submit = """      // Synchronize input fields into React props state
      if (emailInput) {
        emailInput.addEventListener('input', (e) => {
          if (props.setLoginForm) {
            props.setLoginForm(prev => ({ ...prev, email: e.target.value }));
          }
        });
      }

      if (passwordInput) {
        passwordInput.addEventListener('input', (e) => {
          if (props.setLoginForm) {
            props.setLoginForm(prev => ({ ...prev, password: e.target.value }));
          }
        });
      }

      // Real Sign In Button Authentication Execution
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = emailInput ? emailInput.value.trim() : '';
        const password = passwordInput ? passwordInput.value.trim() : '';

        if (!email || !password) {
          showToast('Please enter your work email / ID and password.');
          return;
        }

        if (!activeArcadeGame) {
          triggerCapillarySplash(0.5, 0.5, 1.25);
        }

        if (props.setLoginForm) {
          props.setLoginForm({ email, password });
        }

        if (props.handleLogin) {
          props.handleLogin({ email, password });
        } else {
          showToast(`Welcome back to Attendo, ${email}`);
        }
      });"""

if old_form_submit in script_content:
    script_content = script_content.replace(old_form_submit, new_form_submit)
    print("Replaced loginForm submit with real handleLogin authentication!")
else:
    print("Warning: old_form_submit pattern not found directly")

# Profile script logic
profile_script_logic = """
      // =========================================================================
      // TAB CONTROLS: PROFILES VS THEMES
      // =========================================================================
      const tabProfilesBtn = document.getElementById('tabProfilesBtn');
      const tabThemesBtn = document.getElementById('tabThemesBtn');
      const profilesView = document.getElementById('profilesView');
      const themesView = document.getElementById('themesView');

      if (tabProfilesBtn && tabThemesBtn && profilesView && themesView) {
        tabProfilesBtn.addEventListener('click', () => {
          tabProfilesBtn.classList.add('active');
          tabThemesBtn.classList.remove('active');
          profilesView.classList.remove('hidden');
          themesView.classList.add('hidden');
        });

        tabThemesBtn.addEventListener('click', () => {
          tabThemesBtn.classList.add('active');
          tabProfilesBtn.classList.remove('active');
          themesView.classList.remove('hidden');
          profilesView.classList.add('hidden');
        });
      }

      // Quick Profile Selection: Auto-fills email & password and sets React state
      document.querySelectorAll('.profile-card-item').forEach((item) => {
        item.addEventListener('click', () => {
          const email = item.getAttribute('data-email') || '';
          const pass = item.getAttribute('data-pass') || '';
          const name = item.getAttribute('data-name') || '';

          if (emailInput) emailInput.value = email;
          if (passwordInput) {
            passwordInput.value = pass;
            passwordInput.classList.remove('password-masked');
          }

          if (props.setLoginForm) {
            props.setLoginForm({ email, password: pass });
          }
          if (props.setLoginError) {
            props.setLoginError('');
          }

          triggerCapillarySplash(0.5, 0.5, 1.15);
          showToast(`Profile selected: ${name}. Click Sign In to enter!`);
          if (colorPalettePopover) {
            colorPalettePopover.classList.add('hidden-popover');
          }
        });
      });
"""

script_content += "\n" + profile_script_logic

# Escape template literals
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
    "  handleLogin?: (creds?: { email?: string; password?: string }) => void;\n",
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
    "  // Synchronize incoming login errors from authentication\n",
    "  useEffect(() => {\n",
    "    if (props.loginError) {\n",
    "      const toastMsg = document.getElementById('toastMessage');\n",
    "      const toastEl = document.getElementById('statusToast');\n",
    "      const toastDotEl = document.getElementById('toastDot');\n",
    "      if (toastMsg && toastEl) {\n",
    "        toastMsg.textContent = props.loginError;\n",
    "        if (toastDotEl) toastDotEl.style.backgroundColor = '#ef4444';\n",
    "        toastEl.style.borderColor = '#ef444488';\n",
    "        toastEl.classList.remove('toast-hidden');\n",
    "        setTimeout(() => toastEl.classList.add('toast-hidden'), 3500);\n",
    "      }\n",
    "    }\n",
    "  }, [props.loginError]);\n\n",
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

print('Generated fully-functional ModernLiquidLoginForm.tsx! Size:', os.path.getsize(out_path))
