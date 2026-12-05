import type { HudMode, ThemeId } from '../types';
import { CONKY_THEMES, THEME_ORDER } from '../themes';
import type { ScreenLayout } from './screenLayout';

function hexNoHash(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length >= 6) return clean.slice(0, 6);
  return '1C150C';
}

function panelBgHex(themeId: ThemeId): { hex: string; argbAlpha: number } {
  switch (themeId) {
    case 'kraft':
      return { hex: '1C150C', argbAlpha: 255 };
    case 'neon':
      return { hex: '0D1117', argbAlpha: 235 };
    case 'nord':
      return { hex: 'EDE9E3', argbAlpha: 250 };
    case 'paper':
      return { hex: 'F6F8FA', argbAlpha: 250 };
    case 'sage':
      return { hex: '121A16', argbAlpha: 242 };
    case 'stealth':
      return { hex: '0A0E14', argbAlpha: 240 };
  }
}

export function generateThemeConf(
  themeId: ThemeId,
  layout: ScreenLayout,
  intervalMs: number,
  city: string,
): string {
  const t = CONKY_THEMES[themeId];
  const { conky } = layout;
  const bg = panelBgHex(themeId);
  const updateInterval = (intervalMs / 1000).toFixed(1).replace(/\.0$/, '');
  const isKraft = themeId === 'kraft';
  const isSage = themeId === 'sage';
  const isStealth = themeId === 'stealth';
  const clockFmt = isKraft ? '%H:%M' : '%H:%M:%S';
  const dateFmt = isKraft ? '%a, %d %b' : '%A, %d/%m/%Y';
  const clockPrefix = isStealth ? '⌚ ' : '';
  const datePrefix = isSage ? '☾ ' : '';

  const middleSection = isKraft
    ? `\${font Monospace:size=${conky.fontSize}:bold}\${color1}[ TEMPO · ${city.toUpperCase()} ]\$color\$font \${color ${t.hrColor}}\${stippled_hr 1}\$color\${voffset 2}
\${execi 1800 ~/.config/conky/scripts/weather.sh > /dev/null}\${font Monospace:size=${conky.fontSize + 4}:bold}\${color0}\${execi 300 ~/.config/conky/scripts/weather-icon.sh 0} \${execi 300 jq -r '.current_condition[0].temp_C // "--"' ~/.cache/conky/weather.json}°\$font \${execi 300 ~/.config/conky/scripts/weather-desc.sh 0} \${color4}(sens \${execi 300 jq -r '.current_condition[0].FeelsLikeC // "--"' ~/.cache/conky/weather.json}°)\$color
\${color4}HOJE máx \${execi 300 jq -r '.weather[0].maxtempC // "--"' ~/.cache/conky/weather.json}° · mín \${execi 300 jq -r '.weather[0].mintempC // "--"' ~/.cache/conky/weather.json}° · vento \${execi 300 jq -r '.current_condition[0].windspeedKmph // "--"' ~/.cache/conky/weather.json} km/h\$color
\${color4}\${execi 3600 date -d +1day +%a}\${color} \${execi 600 ~/.config/conky/scripts/weather-icon.sh 1} \${execi 600 jq -r '(.weather[1].maxtempC // "--") + "°/" + (.weather[1].mintempC // "--") + "°"' ~/.cache/conky/weather.json}\${alignr}\${color4}\${execi 3600 date -d +2day +%a}\${color} \${execi 600 ~/.config/conky/scripts/weather-icon.sh 2} \${execi 600 jq -r '(.weather[2].maxtempC // "--") + "°/" + (.weather[2].mintempC // "--") + "°"' ~/.cache/conky/weather.json}\$color`
    : `\${font Monospace:size=${conky.fontSize}:bold}\${color1}${t.sections.top}\$color\$font \${color ${t.hrColor}}\${stippled_hr 1}\$color\${voffset 2}
\${color4}CPU:\$color
\${color2}1.\$color \${top name 1}\${goto 155}\${color4}\${top pid 1}\${alignr}\${color}\${top cpu 1}%
\${color2}2.\$color \${top name 2}\${goto 155}\${color4}\${top pid 2}\${alignr}\${color}\${top cpu 2}%
\${color2}3.\$color \${top name 3}\${goto 155}\${color4}\${top pid 3}\${alignr}\${color}\${top cpu 3}%${
        isSage
          ? ''
          : `
\${voffset 2}\${color4}MEM:\$color
\${color0}1.\$color \${top_mem name 1}\${goto 155}\${color4}\${top_mem pid 1}\${alignr}\${color}\${top_mem mem 1}%
\${color0}2.\$color \${top_mem name 2}\${goto 155}\${color4}\${top_mem pid 2}\${alignr}\${color}\${top_mem mem 2}%
\${color0}3.\$color \${top_mem name 3}\${goto 155}\${color4}\${top_mem pid 3}\${alignr}\${color}\${top_mem mem 3}%`
      }`;

  const swapBarLine =
    !isKraft && !isSage ? `\n\${color1}\${swapbar 5,${conky.barWidth}}\$color` : '';

  return `-- ${t.label} ${t.version} — auto-dimensionado (${layout.screenW}x${layout.screenH})
conky.config = {
    alignment = 'top_right',
    gap_x = ${conky.gapX},
    gap_y = ${conky.gapY},
    minimum_width = ${conky.minWidth},
    maximum_width = ${conky.maxWidth},
    own_window = true,
    own_window_class = 'Conky',
    own_window_type = 'normal',
    own_window_transparent = false,
    own_window_colour = '${bg.hex}',
    own_window_argb_visual = true,
    own_window_argb_value = ${bg.argbAlpha},
    own_window_hints = 'undecorated,below,sticky,skip_taskbar,skip_pager',
    double_buffer = true,
    draw_shades = false,
    draw_outline = false,
    draw_borders = true,
    border_width = 1,
    border_inner_margin = 14,
    border_outer_margin = 0,
    draw_graph_borders = false,
    stippled_borders = 0,
    use_xft = true,
    xftalpha = 1,
    font = 'Monospace:size=${conky.fontSize}',
    update_interval = ${updateInterval},
    cpu_avg_samples = 2,
    net_avg_samples = 2,
    no_buffers = true,
    background = true,
    short_units = true,
    pad_percents = 2,
    default_color = '${t.defaultColor}',
    color0 = '${t.color0}',
    color1 = '${t.color1}',
    color2 = '${t.color2}',
    color3 = '${t.color3}',
    color4 = '${t.color4}',
    color5 = '${t.color5}',
    color6 = '${t.color6}',
}

conky.text = [[
\${font Monospace:size=${Math.max(30, Math.round(conky.fontSize * 3.4))}:bold}\${color1}\${alignr}${clockPrefix}\${time ${clockFmt}}\$font\$color
\${voffset 3}\${font Monospace:size=${Math.max(15, Math.round(conky.fontSize * 1.6))}:bold}\${color3}\${alignr}${datePrefix}\${time ${dateFmt}}\$font\$color
\${voffset 3}\${color ${t.hrColor}}\${stippled_hr 1}\$color
\${voffset 2}\${font Monospace:size=${conky.fontSize}:bold}\${color1}${t.sections.system}\$color\$font \${color ${t.hrColor}}\${stippled_hr 1}\$color
\${color4}Kernel:\${color} \${kernel}\${alignr}\${color4}Up:\${color} \${uptime_short}
\${color4}Load:\${color} \${loadavg 1} \${loadavg 2} \${loadavg 3}\${alignr}\${color}\${user_names}
\${voffset 3}\${font Monospace:size=${conky.fontSize}:bold}\${color1}${t.sections.cpu}\$color\$font \${color ${t.hrColor}}\${stippled_hr 1}\$color\${voffset 2}
\${color4}TOTAL\${goto 90}\${color} \${cpu cpu0}%\${alignr}\${color4}\${freq_g}GHz\$color\${voffset 2}
\${color0}\${cpubar cpu0 6,${conky.barWidth}}\$color\${voffset 2}
\${color4}C0\${goto 52}\${color}\${cpu cpu1}% \${color0}\${cpubar cpu1 5,${conky.coreBarWidth}}\${alignr}\${color4}\${hwmon __HWMON_DEV__ temp __HWMON_CH__}°C\$color
\${color4}C1\${goto 52}\${color}\${cpu cpu2}% \${color0}\${cpubar cpu2 5,${conky.coreBarWidth}}\${alignr}\${color4}\${hwmon __HWMON_DEV__ temp __HWMON_CH__}°C\$color
\${voffset 3}\${font Monospace:size=${conky.fontSize}:bold}\${color1}${t.sections.mem}\$color\$font \${color ${t.hrColor}}\${stippled_hr 1}\$color\${voffset 2}
\${color4}RAM\${goto 80}\${color} \${memperc}% \${color4}\${mem}/\${memmax}\${alignr}\${color}\${memeasyfree} free\$color\${voffset 2}
\${color2}\${membar 6,${conky.barWidth}}\$color\${voffset 2}
\${color4}SWAP\${goto 80}\${color} \${swapperc}% \${color4}\${swap}/\${swapmax}\$color${swapBarLine}
\${voffset 3}\${font Monospace:size=${conky.fontSize}:bold}\${color1}${t.sections.disk}\$color\$font \${color ${t.hrColor}}\${stippled_hr 1}\$color\${voffset 2}
\${color4}/ root \${fs_used_perc /}%\${goto 120}\${color}\${fs_used /}/\${fs_size /}\${alignr}\${color4}\${fs_free /} free\$color\${voffset 2}
\${color2}\${fs_bar 5,${conky.barWidth} /}\$color\${voffset 2}
\${color4}/home \${fs_used_perc /home}%\${goto 120}\${color}\${fs_used /home}/\${fs_size /home}\${alignr}\${color4}\${fs_free /home} free\$color\${voffset 2}
\${color0}\${fs_bar 5,${conky.barWidth} /home}\$color
\${voffset 3}\${font Monospace:size=${conky.fontSize}:bold}\${color1}${t.sections.net} __IFACE__\$color\$font \${color ${t.hrColor}}\${stippled_hr 1}\$color\${voffset 2}
\${if_up __IFACE__}\${color4}IP:\${color} \${addr __IFACE__}\${alignr}\${color4}SSID:\${color} \${wireless_essid __IFACE__}
\${color4}▼ Down:\${color} \${downspeedf __IFACE__} kB/s\${alignr}\${color4}▲ Up:\${color} \${upspeedf __IFACE__} kB/s
\${color0}\${downspeedgraph __IFACE__ 20,${conky.graphWidth} ${hexNoHash(t.hrColor)} ${hexNoHash(t.color0)} -t -l} \${color1}\${upspeedgraph __IFACE__ 20,${conky.graphWidth} ${hexNoHash(t.hrColor)} ${hexNoHash(t.color1)} -t -l}\$color
\${color4}Total ▼ \${color}\${totaldown __IFACE__}\${alignr}\${color4}Total ▲ \${color}\${totalup __IFACE__}\$color
\${else}\${color6}Interface __IFACE__ offline\$color
\${endif}\${voffset 3}
${middleSection}
\${voffset 4}\${color ${t.hrColor}}\${stippled_hr 1}\$color
\${voffset 2}\${alignc}\${font Monospace:size=${conky.fontSize}:bold}\${color1}${t.sections.btc}\$font\$color
\${voffset 2}\${alignc}\${font Monospace:size=${Math.round(conky.fontSize * 2.6)}:bold}\${color2}\${execi 60 ~/.config/conky/scripts/btc.sh}\$font\$color
\${alignc}\${color4}USD • CoinGecko • 60s\$color
\${voffset 2}\${color ${t.hrColor}}\${stippled_hr 1}\$color
\${alignc}\${color6}${t.footerTag}\$color
]]`;
}

export function generateClusterConf(layout: ScreenLayout): string {
  return `-- Cluster Kraft — mostradores analógicos Lua/Cairo auto-dimensionados
conky.config = {
    alignment = 'top_right',
    gap_x = ${layout.conky.gapX},
    gap_y = ${layout.conky.gapY},
    minimum_width = ${layout.clusterWidth},
    maximum_width = ${layout.clusterWidth},
    minimum_height = ${layout.clusterHeight},
    own_window = true,
    own_window_class = 'ConkyCluster',
    own_window_type = 'normal',
    own_window_transparent = false,
    own_window_colour = '1C150C',
    own_window_argb_visual = true,
    own_window_argb_value = 255,
    own_window_hints = 'undecorated,below,sticky,skip_taskbar,skip_pager',
    double_buffer = true,
    draw_shades = false,
    draw_outline = false,
    draw_borders = true,
    border_width = 1,
    draw_graph_borders = false,
    background = true,
    update_interval = 0.2,
    cpu_avg_samples = 2,
    net_avg_samples = 2,
    no_buffers = true,
    use_xft = true,
    font = 'Monospace:size=9',
    lua_load = '__HOME__/.config/conky/cluster/kraft-cluster.lua',
    lua_draw_hook_post = 'kraft_main',
}

conky.text = [[
]];`;
}

export function generateClusterLua(layout: ScreenLayout): string {
  return `-- kraft-cluster.lua — Mostradores analógicos Kraft auto-dimensionados
require("cairo")

local function get_draw_surface()
    if conky_surface ~= nil then
        local ok, s = pcall(conky_surface)
        if ok and s then return s, false end
    end
    if conky_window ~= nil and cairo_xlib_surface_create ~= nil then
        local ok, s = pcall(cairo_xlib_surface_create,
            conky_window.display, conky_window.drawable,
            conky_window.visual, conky_window.width, conky_window.height)
        if ok and s then return s, true end
    end
    return nil, false
end

local CFG = {
    gauge_radius = ${layout.gaugeRadius},
    gauge_gap = ${layout.gaugeGap},
    top_margin = ${Math.max(10, Math.round(layout.gaugeRadius * 0.22))},
    lcd_strip_h = ${layout.lcdStripH},
    ease_rate = 0.22,
    startup_frames = 30,
    net_interface = "__IFACE__",
    net_max_down = 10,
    start_angle = math.pi * 0.75,
    sweep = math.pi * 1.5,
    colors = {
        bezel_light = { 0.85, 0.60, 0.17 },
        bezel_dark  = { 0.23, 0.18, 0.12 },
        face_center = { 0.14, 0.10, 0.05 },
        face_edge   = { 0.11, 0.08, 0.05 },
        face_alpha  = 1,
        tick_major  = { 0.91, 0.86, 0.76 },
        text        = { 0.91, 0.86, 0.76 },
        needle      = { 0.85, 0.60, 0.17 },
        needle_edge = { 0.85, 0.64, 0.25 },
        hub_light   = { 0.85, 0.64, 0.25 },
        hub_dark    = { 0.35, 0.25, 0.12 },
        lcd_bg      = { 0.08, 0.06, 0.03 },
        lcd_border  = { 0.55, 0.48, 0.36 },
        lcd_text    = { 0.85, 0.60, 0.17 },
    },
    zone_colors = {
        low  = { 0.65, 0.42, 0.17 },
        mid  = { 0.85, 0.60, 0.17 },
        high = { 0.78, 0.36, 0.22 },
    },
}

local GAUGES = {
    { key = "cpu",  label = "CPU",  unit = "%",    min = 0,  max = 100, redline = 85, major = 20 },
    { key = "temp", label = "TEMP", unit = "C",    min = 20, max = 100, redline = 80, major = 20 },
    { key = "mem",  label = "MEM",  unit = "%",    min = 0,  max = 100, redline = 90, major = 20 },
    { key = "down", label = "REDE", unit = "MB/s", min = 0,  max = CFG.net_max_down,
      redline = CFG.net_max_down * 0.85, major = CFG.net_max_down / 5, is_net = true },
}

local W = {
    cache = { cpu = 0, temp = 35, mem = 0, down = 0 },
    display = { cpu = 0, temp = 35, mem = 0, down = 0 },
    updates = 0,
}

local function clamp(v, lo, hi)
    if v < lo then return lo end
    if v > hi then return hi end
    return v
end
local function lerp(a, b, t) return a + (b - a) * t end
local function safe_number(s, default) return tonumber(s) or default or 0 end
local function value_to_angle(value, g)
    local t = clamp((value - g.min) / (g.max - g.min), 0, 1)
    return CFG.start_angle + CFG.sweep * t
end

local function zone_color_for(value, g)
    local t = clamp((value - g.min) / (g.max - g.min), 0, 1)
    local rt = clamp((g.redline - g.min) / (g.max - g.min), 0, 1)
    if t <= rt * 0.55 then
        local lt = t / (rt * 0.55 + 1e-6)
        return { lerp(CFG.zone_colors.low[1], CFG.zone_colors.mid[1], lt),
                 lerp(CFG.zone_colors.low[2], CFG.zone_colors.mid[2], lt),
                 lerp(CFG.zone_colors.low[3], CFG.zone_colors.mid[3], lt) }
    end
    local lt = clamp((t - rt * 0.55) / (1 - rt * 0.55 + 1e-6), 0, 1)
    return { lerp(CFG.zone_colors.mid[1], CFG.zone_colors.high[1], lt),
             lerp(CFG.zone_colors.mid[2], CFG.zone_colors.high[2], lt),
             lerp(CFG.zone_colors.mid[3], CFG.zone_colors.high[3], lt) }
end

local function refresh_data()
    W.cache.cpu = clamp(safe_number(conky_parse and conky_parse("\${cpu cpu0}")), 0, 100)
    W.cache.mem = clamp(safe_number(conky_parse and conky_parse("\${memperc}")), 0, 100)
    local temp = safe_number(conky_parse and conky_parse("\${hwmon __HWMON_DEV__ temp __HWMON_CH__}"), W.cache.temp)
    W.cache.temp = (temp > 0) and clamp(temp, 0, 120) or W.cache.temp
    local down_kb = safe_number(conky_parse and conky_parse(string.format("\${downspeedf %s}", CFG.net_interface)))
    W.cache.down = clamp(down_kb / 1024, 0, CFG.net_max_down)
end

local function draw_gauge(cr, cx, cy, r, g, value)
    local inner = r * 0.90
    local bezel = cairo_pattern_create_radial(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r * 1.05)
    cairo_pattern_add_color_stop_rgba(bezel, 0, CFG.colors.bezel_light[1], CFG.colors.bezel_light[2], CFG.colors.bezel_light[3], 1)
    cairo_pattern_add_color_stop_rgba(bezel, 0.6, CFG.colors.bezel_dark[1], CFG.colors.bezel_dark[2], CFG.colors.bezel_dark[3], 1)
    cairo_pattern_add_color_stop_rgba(bezel, 1, 0.03, 0.03, 0.04, 1)
    cairo_arc(cr, cx, cy, r, 0, 2 * math.pi)
    cairo_new_sub_path(cr)
    cairo_arc_negative(cr, cx, cy, inner, 0, -2 * math.pi)
    cairo_set_fill_rule(cr, CAIRO_FILL_RULE_EVEN_ODD)
    cairo_set_source(cr, bezel)
    cairo_fill(cr)
    cairo_set_fill_rule(cr, CAIRO_FILL_RULE_WINDING)
    cairo_pattern_destroy(bezel)

    local face = cairo_pattern_create_radial(cx, cy, inner * 0.1, cx, cy, inner)
    cairo_pattern_add_color_stop_rgba(face, 0, CFG.colors.face_center[1], CFG.colors.face_center[2], CFG.colors.face_center[3], 1)
    cairo_pattern_add_color_stop_rgba(face, 1, CFG.colors.face_edge[1], CFG.colors.face_edge[2], CFG.colors.face_edge[3], 1)
    cairo_arc(cr, cx, cy, inner, 0, 2 * math.pi)
    cairo_set_source(cr, face)
    cairo_fill(cr)
    cairo_pattern_destroy(face)

    local zc = zone_color_for(value, g)
    cairo_set_line_width(cr, 2.4)
    cairo_set_source_rgba(cr, zc[1], zc[2], zc[3], 0.85)
    cairo_arc(cr, cx, cy, r * 0.86, CFG.start_angle, value_to_angle(value, g))
    cairo_stroke(cr)

    local num_major = math.floor((g.max - g.min) / g.major + 0.5)
    for i = 0, num_major do
        local v = g.min + i * g.major
        local ang = value_to_angle(v, g)
        cairo_move_to(cr, cx + math.cos(ang) * r * 0.90, cy + math.sin(ang) * r * 0.90)
        cairo_line_to(cr, cx + math.cos(ang) * r * 0.74, cy + math.sin(ang) * r * 0.74)
        cairo_set_line_width(cr, 2.0)
        cairo_set_source_rgba(cr, CFG.colors.tick_major[1], CFG.colors.tick_major[2], CFG.colors.tick_major[3], 0.95)
        cairo_stroke(cr)
        local lx, ly = cx + math.cos(ang) * r * 0.59, cy + math.sin(ang) * r * 0.59
        cairo_select_font_face(cr, "Sans", CAIRO_FONT_SLANT_NORMAL, CAIRO_FONT_WEIGHT_BOLD)
        cairo_set_font_size(cr, 9)
        local txt = tostring(math.floor(v + 0.5))
        local ext = cairo_text_extents_t:create()
        cairo_text_extents(cr, txt, ext)
        cairo_set_source_rgba(cr, CFG.colors.text[1], CFG.colors.text[2], CFG.colors.text[3], 0.9)
        cairo_move_to(cr, lx - ext.width / 2, ly + ext.height / 2)
        cairo_show_text(cr, txt)
    end

    cairo_select_font_face(cr, "Sans", CAIRO_FONT_SLANT_NORMAL, CAIRO_FONT_WEIGHT_BOLD)
    cairo_set_font_size(cr, 10)
    local lext = cairo_text_extents_t:create()
    cairo_text_extents(cr, g.label, lext)
    cairo_set_source_rgba(cr, CFG.colors.text[1], CFG.colors.text[2], CFG.colors.text[3], 1)
    cairo_move_to(cr, cx - lext.width / 2, cy - r * 0.20)
    cairo_show_text(cr, g.label)

    local lw, lh = r * 1.30, r * 0.30
    local lx, ly = cx - lw / 2, cy + r * 0.28
    cairo_rectangle(cr, lx, ly, lw, lh)
    cairo_set_source_rgba(cr, CFG.colors.lcd_bg[1], CFG.colors.lcd_bg[2], CFG.colors.lcd_bg[3], 0.9)
    cairo_fill_preserve(cr)
    cairo_set_source_rgba(cr, CFG.colors.lcd_border[1], CFG.colors.lcd_border[2], CFG.colors.lcd_border[3], 0.8)
    cairo_set_line_width(cr, 1)
    cairo_stroke(cr)
    local txt = g.is_net and ((value < 1) and string.format("%dKB", math.floor(value * 1024 + 0.5)) or string.format("%.1fMB", value))
                or (g.key == "temp" and string.format("%dC", math.floor(value + 0.5)) or string.format("%d%s", math.floor(value + 0.5), g.unit))
    cairo_select_font_face(cr, "Monospace", CAIRO_FONT_SLANT_NORMAL, CAIRO_FONT_WEIGHT_BOLD)
    cairo_set_font_size(cr, lh * 0.58)
    local ext = cairo_text_extents_t:create()
    cairo_text_extents(cr, txt, ext)
    cairo_set_source_rgba(cr, zc[1] * 0.6 + 0.4, zc[2] * 0.6 + 0.4, zc[3] * 0.6 + 0.4, 0.95)
    cairo_move_to(cr, cx - ext.width / 2, ly + lh / 2 + ext.height / 2)
    cairo_show_text(cr, txt)

    local angle = value_to_angle(value, g)
    local len, tail, hw = r * 0.70, r * 0.16, 3.0
    local tip_x, tip_y = cx + math.cos(angle) * len, cy + math.sin(angle) * len
    local perp = angle + math.pi / 2
    local bx, by = math.cos(perp) * hw, math.sin(perp) * hw
    local tx, ty = cx - math.cos(angle) * tail, cy - math.sin(angle) * tail
    cairo_move_to(cr, tx + bx, ty + by)
    cairo_line_to(cr, tip_x, tip_y)
    cairo_line_to(cr, tx - bx, ty - by)
    cairo_close_path(cr)
    cairo_set_source_rgba(cr, CFG.colors.needle[1], CFG.colors.needle[2], CFG.colors.needle[3], 1)
    cairo_fill(cr)

    cairo_arc(cr, cx, cy, r * 0.11, 0, 2 * math.pi)
    cairo_set_source_rgba(cr, CFG.colors.hub_light[1], CFG.colors.hub_light[2], CFG.colors.hub_light[3], 1)
    cairo_fill(cr)
end

local function draw_strip(cr, x, y, w, h)
    cairo_rectangle(cr, x, y, w, h)
    cairo_set_source_rgba(cr, CFG.colors.lcd_bg[1], CFG.colors.lcd_bg[2], CFG.colors.lcd_bg[3], 0.72)
    cairo_fill_preserve(cr)
    cairo_set_source_rgba(cr, CFG.colors.lcd_border[1], CFG.colors.lcd_border[2], CFG.colors.lcd_border[3], 0.85)
    cairo_set_line_width(cr, 1)
    cairo_stroke(cr)
    local btc = (conky_parse and conky_parse("\${execi 60 ~/.config/conky/scripts/btc.sh}")) or ""
    btc = btc:gsub("%s+", "")
    local tmp = (conky_parse and conky_parse("\${execi 300 jq -r '.current_condition[0].temp_C // \"--\"' ~/.cache/conky/weather.json}")) or ""
    tmp = tmp:gsub("%s+", "")
    local top_txt = string.format("%s · %s · %sC", os.date("%H:%M:%S"), os.date("%d/%m"), tmp ~= "" and tmp or "--")
    cairo_select_font_face(cr, "Monospace", CAIRO_FONT_SLANT_NORMAL, CAIRO_FONT_WEIGHT_BOLD)
    cairo_set_font_size(cr, math.max(14, h * 0.30))
    local ext1 = cairo_text_extents_t:create()
    cairo_text_extents(cr, top_txt, ext1)
    cairo_set_source_rgba(cr, 0.91, 0.86, 0.76, 0.95)
    cairo_move_to(cr, x + (w - ext1.width) / 2, y + h * 0.34)
    cairo_show_text(cr, top_txt)

    local btc_txt = "BTC " .. (btc ~= "" and btc or "$--")
    cairo_set_font_size(cr, math.max(16, h * 0.41))
    local ext2 = cairo_text_extents_t:create()
    cairo_text_extents(cr, btc_txt, ext2)
    cairo_set_source_rgba(cr, CFG.colors.lcd_text[1], CFG.colors.lcd_text[2], CFG.colors.lcd_text[3], 1.0)
    cairo_move_to(cr, x + (w - ext2.width) / 2, y + h * 0.80)
    cairo_show_text(cr, btc_txt)
end

function conky_kraft_main()
    refresh_data()
    W.updates = W.updates + 1
    if W.updates < CFG.startup_frames then
        local half = CFG.startup_frames / 2
        local t = (W.updates < half) and (W.updates / half) or (1 - (W.updates - half) / half)
        for _, g in ipairs(GAUGES) do W.display[g.key] = g.min + (g.max - g.min) * clamp(t, 0, 1) end
    else
        for _, g in ipairs(GAUGES) do W.display[g.key] = lerp(W.display[g.key], W.cache[g.key], CFG.ease_rate) end
    end
    local surface, owns = get_draw_surface()
    if not surface then return end
    local cr = cairo_create(surface)
    local r = CFG.gauge_radius
    local cx = (conky_window and conky_window.width / 2) or 160
    local cy = CFG.top_margin + r
    for _, g in ipairs(GAUGES) do
        draw_gauge(cr, cx, cy, r, g, W.display[g.key])
        cy = cy + 2 * r + CFG.gauge_gap
    end
    draw_strip(cr, 14, cy + 2 - CFG.gauge_gap + 6, (cx * 2) - 28, CFG.lcd_strip_h)
    cairo_destroy(cr)
    if owns then cairo_surface_destroy(surface) end
end`;
}

export function generateBottomBlockConfs(layout: ScreenLayout, city: string): Record<string, string> {
  const { blockWidth, blockGapsX } = layout.conky;
  const barW = Math.max(180, blockWidth - 28);
  const graphW = Math.max(80, Math.floor((barW - 16) / 2));

  const header = (cls: string, gapX: number) => `conky.config = {
    alignment = 'bottom_left',
    gap_x = ${gapX},
    gap_y = 12,
    minimum_width = ${blockWidth},
    maximum_width = ${blockWidth},
    own_window = true,
    own_window_class = '${cls}',
    own_window_type = 'normal',
    own_window_transparent = false,
    own_window_colour = '1C150C',
    own_window_argb_visual = true,
    own_window_argb_value = 255,
    own_window_hints = 'undecorated,below,sticky,skip_taskbar,skip_pager',
    double_buffer = true,
    draw_shades = false,
    draw_outline = false,
    draw_borders = true,
    border_width = 1,
    border_inner_margin = 10,
    draw_graph_borders = false,
    use_xft = true,
    font = 'Monospace:size=8',
    update_interval = 1,
    cpu_avg_samples = 2,
    net_avg_samples = 2,
    no_buffers = true,
    background = true,
    short_units = true,
    pad_percents = 2,
    default_color = '#E8DCC3',
    color0 = '#D99A2B',
    color1 = '#D99A2B',
    color2 = '#A66A2C',
    color3 = '#D9A441',
    color4 = '#8C7B5D',
    color5 = '#A66A2C',
    color6 = '#C75B39',
}`;

  return {
    'bloco1-sistema.conf': `${header('ConkyBloco1', blockGapsX[0])}

conky.text = [[
\${font Monospace:size=8:bold}\${color1}[ SISTEMA · CPU ]\$color\$font \${color #3A2E1F}\${stippled_hr 1}\$color
\${color4}kernel\${color} \${kernel}\${alignr}\${color4}up \${color}\${uptime_short}
\${color0}\${cpugauge cpu0 26,44}\${goto 58}\${voffset -22}\${font Monospace:size=11:bold}\${color}\${cpu cpu0}%\$font \${color4}\${freq_g}GHz · load \${color}\${loadavg 1}\$color
\${color0}\${cpubar cpu0 5,${barW}}\$color
\${color4}C0 \${color}\${cpu cpu1}% \${hwmon __HWMON_DEV__ temp __HWMON_CH__}°C\${alignr}\${color4}C1 \${color}\${cpu cpu2}% \${hwmon __HWMON_DEV__ temp __HWMON_CH__}°C\$color
]]`,

    'bloco2-mem.conf': `${header('ConkyBloco2', blockGapsX[1])}

conky.text = [[
\${font Monospace:size=8:bold}\${color1}[ MEMÓRIA · DISCOS ]\$color\$font \${color #3A2E1F}\${stippled_hr 1}\$color
\${color2}\${memgauge 26,44}\${goto 58}\${voffset -22}\${font Monospace:size=11:bold}\${color}\${memperc}%\$font \${color4}\${mem}/\${memmax} · swap \${color}\${swapperc}%\$color
\${color2}\${membar 5,${barW}}\$color
\${color4}/ \${color}\${fs_used /}/\${fs_size /} \${fs_used_perc /}%\${alignr}\${color4}/home \${color}\${fs_used_perc /home}%\$color
\${color0}\${fs_bar 5,${barW} /}\$color
]]`,

    'bloco3-rede.conf': `${header('ConkyBloco3', blockGapsX[2])}

conky.text = [[
\${font Monospace:size=8:bold}\${color1}[ LINHA · REDE ]\$color\$font \${color #3A2E1F}\${stippled_hr 1}\$color
\${if_up __IFACE__}\${color4}IP \${color}\${addr __IFACE__}\${alignr}\${font Monospace:size=10:bold}\${color4}▼\${color} \${downspeedf __IFACE__} \${color4}▲\${color} \${upspeedf __IFACE__}\$font
\${color0}\${downspeedgraph __IFACE__ 26,${graphW} 3A2E1F D99A2B -t -l} \${color1}\${upspeedgraph __IFACE__ 26,${graphW} 3A2E1F A66A2C -t -l}\$color
\${color4}TTL ▼ \${color}\${totaldown __IFACE__}\${alignr}\${color4}▲ \${color}\${totalup __IFACE__}\$color\${else}\${color6}offline — verifique a rede\$color\${endif}
]]`,

    'bloco4-tempo.conf': `${header('ConkyBloco4', blockGapsX[3])}

conky.text = [[
\${font Monospace:size=8:bold}\${color1}[ TEMPO · ${city.toUpperCase()} ]\$color\$font \${color #3A2E1F}\${stippled_hr 1}\$color
\${execi 1800 ~/.config/conky/scripts/weather.sh > /dev/null}\${font Monospace:size=11:bold}\${color0}\${execi 300 ~/.config/conky/scripts/weather-icon.sh 0} \${execi 300 jq -r '.current_condition[0].temp_C // "--"' ~/.cache/conky/weather.json}°\$font \${execi 300 ~/.config/conky/scripts/weather-desc.sh 0}\${alignr}\${color4}máx \${execi 300 jq -r '.weather[0].maxtempC // "--"' ~/.cache/conky/weather.json}° · mín \${execi 300 jq -r '.weather[0].mintempC // "--"' ~/.cache/conky/weather.json}°\$color
\${color4}umid \${execi 300 jq -r '.current_condition[0].humidity // "--"' ~/.cache/conky/weather.json}% · vento \${execi 300 jq -r '.current_condition[0].windspeedKmph // "--"' ~/.cache/conky/weather.json} km/h\$color
\${voffset 3}\${color4}BTC · USD\${alignr}\${font Monospace:size=18:bold}\${color0}\${execi 60 ~/.config/conky/scripts/btc.sh}\$font\$color
]]`,
  };
}

export function generateThemeBarPy(): string {
  return `#!/usr/bin/env python3
# theme-bar.py — Barra flutuante com botões de estilo abaixo do Conky HUD
import os
import re
import subprocess
import gi

gi.require_version("Gtk", "3.0")
from gi.repository import Gdk, GLib, Gtk

CFG = os.path.expanduser("~/.config/conky")
CACHE = os.path.expanduser("~/.cache/conky")
SWITCH_SH = os.path.join(CFG, "scripts", "theme-switch.sh")

THEMES = [
    ("kraft", "1. Kraft", "#D99A2B"),
    ("neon", "2. Neon", "#FF4DF2"),
    ("nord", "3. Nord", "#4A6572"),
    ("paper", "4. Paper", "#7C2191"),
    ("sage", "5. Sage", "#9CAF88"),
    ("stealth", "6. Stealth", "#FFB000"),
]

MODES = [
    ("cluster", "Cluster"),
    ("blocks", "Blocos"),
]


def read_state():
    mode = "sidebar"
    theme = "kraft"
    try:
        with open(os.path.join(CACHE, "mode.current"), "r", encoding="utf-8") as f:
            mode = f.read().strip() or "sidebar"
    except OSError:
        pass
    try:
        with open(os.path.join(CACHE, "theme.current"), "r", encoding="utf-8") as f:
            theme = f.read().strip() or "kraft"
    except OSError:
        pass
    return mode, theme


def primary_geometry():
    display = Gdk.Display.get_default()
    if display is None:
        return 0, 0, 1360, 768
    mon = display.get_primary_monitor() or display.get_monitor(0)
    if mon is None:
        return 0, 0, 1360, 768
    g = mon.get_geometry()
    return g.x, g.y, g.width, g.height


def find_conky_bottom(mon_x, mon_y, mon_w, mon_h):
    try:
        out = subprocess.check_output(
            ["xwininfo", "-root", "-tree"],
            stderr=subprocess.DEVNULL,
            text=True,
            timeout=1.5,
        )
        best_bottom = None
        for line in out.splitlines():
            if '"Conky"' in line or '"ConkyCluster"' in line:
                m = re.search(r"(\\d+)x(\\d+)\\+(-?\\d+)\\+(-?\\d+)", line)
                if m:
                    h = int(m.group(2))
                    x = int(m.group(3))
                    y = int(m.group(4))
                    if x >= mon_x + mon_w // 2 and h > 150:
                        b = y + h
                        if best_bottom is None or b > best_bottom:
                            best_bottom = b
        return best_bottom
    except Exception:
        return None


class ThemeBar(Gtk.Window):
    def __init__(self):
        super().__init__(type=Gtk.WindowType.TOPLEVEL)
        self.set_title("Conky Theme Bar")
        self.set_decorated(False)
        self.set_skip_taskbar_hint(True)
        self.set_skip_pager_hint(True)
        self.set_keep_below(True)
        self.set_resizable(False)
        self.stick()

        _, _, mon_w, _ = primary_geometry()
        self.hud_w = max(300, min(460, int(mon_w * 0.235)))
        self.gap_x = max(10, int(mon_w * 0.009))
        self.set_default_size(self.hud_w, -1)

        css = Gtk.CssProvider()
        css_lines = [
            "window { background-color: rgba(10, 12, 16, 0.92); border: 1px solid #3A2E1F; border-radius: 10px; }",
            "button.hud-btn { background: rgba(255,255,255,0.05); color: #c9d1d9; border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; padding: 5px 6px; font-family: Monospace; font-size: 11px; font-weight: bold; }",
            "button.hud-btn:hover { background: rgba(255,255,255,0.12); }",
        ]
        for tid, _, color in THEMES:
            css_lines.append(
                f"button.active-{tid} {{ background: {color}; color: #081018; border-color: {color}; }}"
            )
        css_lines.append(
            "button.active-mode { background: #D99A2B; color: #1C150C; border-color: #D99A2B; }"
        )
        css.load_from_data("\\n".join(css_lines).encode("utf-8"))
        Gtk.StyleContext.add_provider_for_screen(
            Gdk.Screen.get_default(), css, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION
        )

        outer = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=4)
        outer.set_margin_top(6)
        outer.set_margin_bottom(6)
        outer.set_margin_start(6)
        outer.set_margin_end(6)
        self.add(outer)

        grid = Gtk.Grid(column_spacing=4, row_spacing=4, column_homogeneous=True)
        outer.pack_start(grid, False, False, 0)

        self.buttons = {}
        for idx, (tid, label, _) in enumerate(THEMES):
            btn = Gtk.Button(label=label)
            btn.get_style_context().add_class("hud-btn")
            btn.connect("clicked", self.on_select, tid)
            grid.attach(btn, idx % 3, idx // 3, 1, 1)
            self.buttons[tid] = btn

        mode_box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=4, homogeneous=True)
        outer.pack_start(mode_box, False, False, 0)
        for mid, label in MODES:
            btn = Gtk.Button(label=label)
            btn.get_style_context().add_class("hud-btn")
            btn.connect("clicked", self.on_select, mid)
            mode_box.pack_start(btn, True, True, 0)
            self.buttons[mid] = btn

        self.show_all()
        self.refresh_ui()
        GLib.timeout_add(700, self.reposition)
        GLib.timeout_add(1200, self.poll_state)

    def on_select(self, _btn, target):
        try:
            subprocess.Popen([SWITCH_SH, target], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except Exception:
            pass
        GLib.timeout_add(150, self.refresh_ui)
        GLib.timeout_add(900, self.reposition)

    def refresh_ui(self):
        mode, theme = read_state()
        for tid, _, _ in THEMES:
            sc = self.buttons[tid].get_style_context()
            if mode == "sidebar" and theme == tid:
                sc.add_class(f"active-{tid}")
            else:
                sc.remove_class(f"active-{tid}")
        for mid, _ in MODES:
            sc = self.buttons[mid].get_style_context()
            if mode == mid:
                sc.add_class("active-mode")
            else:
                sc.remove_class("active-mode")
        return False

    def reposition(self):
        mon_x, mon_y, mon_w, mon_h = primary_geometry()
        alloc = self.get_allocation()
        bar_h = max(72, alloc.height)
        x = mon_x + mon_w - self.hud_w - self.gap_x
        mode, _ = read_state()
        if mode == "blocks":
            y = mon_y + max(24, int(mon_h * 0.036))
        else:
            bottom = find_conky_bottom(mon_x, mon_y, mon_w, mon_h)
            if bottom is not None:
                y = min(mon_y + mon_h - bar_h - 36, bottom + 8)
            else:
                y = mon_y + mon_h - bar_h - 42
        self.move(x, y)
        return False

    def poll_state(self):
        self.refresh_ui()
        self.reposition()
        return True


if __name__ == "__main__":
    win = ThemeBar()
    win.connect("destroy", Gtk.main_quit)
    Gtk.main()
`;
}

export function generateStartScript(): string {
  return `#!/usr/bin/env bash
# start-conky.sh — Auto-detecta resolução da tela, interface de rede, sensor térmico e modo ativo
set -euo pipefail

CFG="\${HOME}/.config/conky"
CACHE="\${HOME}/.cache/conky"
mkdir -p "$CACHE"

MODE_FILE="\${CACHE}/mode.current"
THEME_FILE="\${CACHE}/theme.current"
MODE=$(cat "$MODE_FILE" 2>/dev/null || echo "sidebar")
THEME=$(cat "$THEME_FILE" 2>/dev/null || echo "kraft")

# 1. Auto-detecção da resolução do monitor principal (xrandr / xdpyinfo)
RES=$(xrandr --current 2>/dev/null | awk '/ primary / {for(i=1;i<=NF;i++) if($i ~ /^[0-9]+x[0-9]+\\+/) {split($i,a,"+"); print a[1]; exit}}')
if [[ -z "\${RES:-}" ]]; then
  RES=$(xdpyinfo 2>/dev/null | awk '/dimensions:/ {print $2; exit}')
fi
SCREEN_W="\${RES%x*}"; SCREEN_W="\${SCREEN_W:-1360}"
SCREEN_H="\${RES#*x}"; SCREEN_H="\${SCREEN_H:-768}"

# 2. Auto-detecção da interface de rede ativa
IFACE=$(ip route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i=="dev") {print $(i+1); exit}}')
IFACE="\${IFACE:-wlan0}"

# 3. Auto-detecção de sensor térmico CPU em /sys/class/hwmon
HWMON_DEV=0
HWMON_CH=1
for d in /sys/class/hwmon/hwmon*; do
  [[ -d "$d" ]] || continue
  NAME=$(cat "$d/name" 2>/dev/null || echo "")
  if [[ "$NAME" =~ coretemp|k10temp|zenpower|acpitz|thinkpad ]]; then
    HWMON_DEV="\${d##*hwmon}"
    for t in "$d"/temp*_input; do
      [[ -f "$t" ]] || continue
      CH=$(basename "$t" | sed -E 's/temp([0-9]+)_input/\\1/')
      HWMON_CH="$CH"
      break 2
    done
  fi
done

# Inicia a barra flutuante de botões de estilo (abaixo do card do BTC) caso ainda não esteja rodando
if [[ -f "\${CFG}/scripts/theme-bar.py" ]] && command -v python3 >/dev/null 2>&1; then
  if ! pgrep -f "conky/scripts/theme-bar.py" >/dev/null 2>&1; then
    nohup python3 "\${CFG}/scripts/theme-bar.py" >/dev/null 2>&1 &
  fi
fi

pkill -x conky || true
sleep 0.3

if [[ "$MODE" == "cluster" ]]; then
  AVAIL_H=$(( SCREEN_H - 160 ))
  (( AVAIL_H < 400 )) && AVAIL_H=400
  R=$(( (AVAIL_H - 100) / 9 ))
  (( R < 38 )) && R=38
  (( R > 72 )) && R=72
  GAP=$(( R * 20 / 100 ))
  (( GAP < 8 )) && GAP=8
  TOP_M=$(( R * 22 / 100 ))
  (( TOP_M < 10 )) && TOP_M=10
  LCD_H=$(( R * 102 / 100 ))
  (( LCD_H < 54 )) && LCD_H=54
  CW=$(( R * 552 / 100 ))
  CH=$(( TOP_M + 8 * R + 3 * GAP + LCD_H + 16 ))
  GAP_X=$(( SCREEN_W * 9 / 1000 ))
  GAP_Y=$(( SCREEN_H * 36 / 1000 ))

  sed -E -e "s|__HOME__|\${HOME}|g" \\
      -e "s/__IFACE__/\${IFACE}/g" \\
      -e "s/__HWMON_DEV__/\${HWMON_DEV}/g" \\
      -e "s/__HWMON_CH__/\${HWMON_CH}/g" \\
      -e "s/gauge_radius = [0-9]+/gauge_radius = \${R}/" \\
      -e "s/gauge_gap = [0-9]+/gauge_gap = \${GAP}/" \\
      -e "s/top_margin = [0-9]+/top_margin = \${TOP_M}/" \\
      -e "s/lcd_strip_h = [0-9]+/lcd_strip_h = \${LCD_H}/" \\
      "\${CFG}/cluster/kraft-cluster.lua" > /tmp/kraft-cluster.generated.lua

  sed -E -e "s|__HOME__/.config/conky/cluster/kraft-cluster.lua|/tmp/kraft-cluster.generated.lua|g" \\
      -e "s/minimum_width = [0-9]+/minimum_width = \${CW}/" \\
      -e "s/maximum_width = [0-9]+/maximum_width = \${CW}/" \\
      -e "s/minimum_height = [0-9]+/minimum_height = \${CH}/" \\
      -e "s/gap_x = [0-9]+/gap_x = \${GAP_X}/" \\
      -e "s/gap_y = [0-9]+/gap_y = \${GAP_Y}/" \\
      "\${CFG}/cluster/kraft-cluster.conf" > /tmp/kraft-cluster.generated.conf

  exec conky -c /tmp/kraft-cluster.generated.conf
fi

if [[ "$MODE" == "blocks" ]]; then
  MARGIN=$(( SCREEN_W * 9 / 1000 ))
  (( MARGIN < 10 )) && MARGIN=10
  BW=$(( (SCREEN_W - MARGIN * 5) / 4 ))
  BAR_W=$(( BW - 28 ))
  GRAPH_W=$(( (BAR_W - 16) / 2 ))
  IDX=0
  for f in "\${CFG}/blocks"/bloco*.conf; do
    GX=$(( MARGIN + IDX * (BW + MARGIN) ))
    OUT="/tmp/$(basename "$f")"
    sed -E \\
      -e "s/gap_x = [0-9]+/gap_x = \${GX}/" \\
      -e "s/minimum_width = [0-9]+/minimum_width = \${BW}/" \\
      -e "s/maximum_width = [0-9]+/maximum_width = \${BW}/" \\
      -e "s/(cpubar [^ ]+ [0-9]+,)[0-9]+/\\1\${BAR_W}/g" \\
      -e "s/(membar [0-9]+,)[0-9]+/\\1\${BAR_W}/g" \\
      -e "s/(fs_bar [0-9]+,)[0-9]+/\\1\${BAR_W}/g" \\
      -e "s/(downspeedgraph [^ ]+ [0-9]+,)[0-9]+/\\1\${GRAPH_W}/g" \\
      -e "s/(upspeedgraph [^ ]+ [0-9]+,)[0-9]+/\\1\${GRAPH_W}/g" \\
      -e "s/__IFACE__/\${IFACE}/g" \\
      -e "s/__HWMON_DEV__/\${HWMON_DEV}/g" \\
      -e "s/__HWMON_CH__/\${HWMON_CH}/g" \\
      "$f" > "$OUT"
    conky -c "$OUT" &
    IDX=$(( IDX + 1 ))
  done
  wait
  exit 0
fi

# Modo Sidebar (6 temas)
TEMPLATE="\${CFG}/themes/\${THEME}.conf"
[[ -f "$TEMPLATE" ]] || TEMPLATE="\${CFG}/conky.conf"

HUD_W=$(( SCREEN_W * 235 / 1000 ))
(( HUD_W < 300 )) && HUD_W=300
(( HUD_W > 460 )) && HUD_W=460
HUD_MAX=$(( HUD_W + 15 ))
GAP_X=$(( SCREEN_W * 9 / 1000 ))
(( GAP_X < 10 )) && GAP_X=10
GAP_Y=$(( SCREEN_H * 36 / 1000 ))
(( GAP_Y < 24 )) && GAP_Y=24
BAR_W=$(( HUD_W - 20 ))
CORE_BAR_W=$(( (BAR_W - 18) * 36 / 100 ))
GRAPH_W=$(( (BAR_W - 16) / 2 ))
FONT_SZ=9
(( SCREEN_W >= 1800 )) && FONT_SZ=10
(( SCREEN_W >= 2400 )) && FONT_SZ=11

OUT="/tmp/conky.generated.conf"
sed -E \\
  -e "s/minimum_width = [0-9]+/minimum_width = \${HUD_W}/" \\
  -e "s/maximum_width = [0-9]+/maximum_width = \${HUD_MAX}/" \\
  -e "s/gap_x = [0-9]+/gap_x = \${GAP_X}/" \\
  -e "s/gap_y = [0-9]+/gap_y = \${GAP_Y}/" \\
  -e "s/Monospace:size=[0-9]+/Monospace:size=\${FONT_SZ}/" \\
  -e "s/(cpubar cpu0 [0-9]+,)[0-9]+/\\1\${BAR_W}/g" \\
  -e "s/(cpubar cpu[12] [0-9]+,)[0-9]+/\\1\${CORE_BAR_W}/g" \\
  -e "s/(membar [0-9]+,)[0-9]+/\\1\${BAR_W}/g" \\
  -e "s/(fs_bar [0-9]+,)[0-9]+/\\1\${BAR_W}/g" \\
  -e "s/(downspeedgraph [^ ]+ [0-9]+,)[0-9]+/\\1\${GRAPH_W}/g" \\
  -e "s/(upspeedgraph [^ ]+ [0-9]+,)[0-9]+/\\1\${GRAPH_W}/g" \\
  -e "s/__IFACE__/\${IFACE}/g" \\
  -e "s/__HWMON_DEV__/\${HWMON_DEV}/g" \\
  -e "s/__HWMON_CH__/\${HWMON_CH}/g" \\
  "$TEMPLATE" > "$OUT"

exec conky -c "$OUT"
`;
}

export function generateInstallScript(
  activeMode: HudMode,
  activeTheme: ThemeId,
  layout: ScreenLayout,
  intervalMs: number,
  city: string,
): string {
  const effectiveMode = activeMode === 'compare' ? 'sidebar' : activeMode;
  const themeBlocks = THEME_ORDER.map((id) => {
    const conf = generateThemeConf(id, layout, intervalMs, city);
    return `cat > "\${CFG}/themes/${id}.conf" << 'EOF_THEME_${id.toUpperCase()}'
${conf}
EOF_THEME_${id.toUpperCase()}`;
  }).join('\n\n');

  const clusterConf = generateClusterConf(layout);
  const clusterLua = generateClusterLua(layout);
  const blockConfs = generateBottomBlockConfs(layout, city);
  const startScript = generateStartScript();
  const themeBarPy = generateThemeBarPy();

  const blockWrites = Object.entries(blockConfs)
    .map(
      ([fname, content]) => `cat > "\${CFG}/blocks/${fname}" << 'EOF_${fname.replace(/[^a-zA-Z0-9]/g, '_')}'
${content}
EOF_${fname.replace(/[^a-zA-Z0-9]/g, '_')}`,
    )
    .join('\n\n');

  return `#!/usr/bin/env bash
# install-conky-hud.sh — Instalador completo Conky HUD (6 Temas + Barra de Estilos + Cluster + Blocos + Auto-tela)
# Execute no seu PC Linux com: bash install-conky-hud.sh
set -euo pipefail

echo "==> 1/5 Verificando dependências (conky-all, curl, jq, x11-xserver-utils, python3-gi)..."
if command -v apt-get >/dev/null 2>&1; then
  sudo apt-get update -qq
  sudo apt-get install -y conky-all curl jq lm-sensors x11-xserver-utils python3-gi gir1.2-gtk-3.0
fi

CFG="\${HOME}/.config/conky"
CACHE="\${HOME}/.cache/conky"
AUTO="\${HOME}/.config/autostart"
mkdir -p "\${CFG}/themes" "\${CFG}/blocks" "\${CFG}/cluster" "\${CFG}/scripts" "\${CACHE}" "\${AUTO}"

echo "==> 2/5 Gravando scripts auxiliares (BTC, Clima para ${city}, Theme Switch)..."
cat > "\${CFG}/scripts/btc.sh" << 'EOF_BTC'
#!/usr/bin/env bash
CACHE_DIR="\${HOME}/.cache/conky"
CACHE_FILE="\${CACHE_DIR}/btc.cache"
mkdir -p "$CACHE_DIR"
if [[ ! -f "$CACHE_FILE" ]] || [[ $(($(date +%s) - $(stat -c %Y "$CACHE_FILE" 2>/dev/null || echo 0))) -gt 60 ]]; then
  RESP=$(curl -s --max-time 5 "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd" 2>/dev/null || true)
  PRICE=$(echo "$RESP" | jq -r '.bitcoin.usd // empty' 2>/dev/null | cut -d'.' -f1)
  if [[ -n "$PRICE" && "$PRICE" =~ ^[0-9]+$ ]]; then
    LC_NUMERIC=en_US.UTF-8 printf "\\$%'.0f" "$PRICE" > "$CACHE_FILE"
  fi
fi
[[ -f "$CACHE_FILE" ]] && cat "$CACHE_FILE" || echo "\\$---"
EOF_BTC

cat > "\${CFG}/scripts/weather.sh" << 'EOF_WTHR'
#!/usr/bin/env bash
CACHE_DIR="\${HOME}/.cache/conky"
WXC="\${CACHE_DIR}/weather.json"
mkdir -p "$CACHE_DIR"
CITY="${city}"
Q=$(echo "$CITY" | tr ' ' '+')
if [[ ! -f "$WXC" ]] || [[ $(($(date +%s) - $(stat -c %Y "$WXC" 2>/dev/null || echo 0))) -gt 1800 ]]; then
  curl -s --max-time 10 "https://wttr.in/\${Q}?format=j1" -o "\${WXC}.tmp" 2>/dev/null && \\
    jq -e '.current_condition' "\${WXC}.tmp" >/dev/null 2>&1 && mv "\${WXC}.tmp" "$WXC"
fi
EOF_WTHR

cat > "\${CFG}/scripts/weather-icon.sh" << 'EOF_WICON'
#!/usr/bin/env bash
WXC="\${HOME}/.cache/conky/weather.json"
IDX="\${1:-0}"
CODE=$(jq -r ".current_condition[0].weatherCode // empty" "$WXC" 2>/dev/null)
[[ "$IDX" != "0" ]] && CODE=$(jq -r ".weather[$IDX].hourly[4].weatherCode // empty" "$WXC" 2>/dev/null)
case "$CODE" in
  113) echo "☀" ;;
  116) echo "⛅" ;;
  119|122) echo "☁" ;;
  143|248|260) echo "≈" ;;
  176|263|266|293|296|299|353|356|302|308|359) echo "☂" ;;
  200|386) echo "⚡" ;;
  227|230|281|282|311|314|317|320|323|326|329|332|335|338|350|362|365|368|371|374|377) echo "❄" ;;
  *) echo "☁" ;;
esac
EOF_WICON

cat > "\${CFG}/scripts/weather-desc.sh" << 'EOF_WDESC'
#!/usr/bin/env bash
WXC="\${HOME}/.cache/conky/weather.json"
CODE=$(jq -r ".current_condition[0].weatherCode // empty" "$WXC" 2>/dev/null)
case "$CODE" in
  113) echo "Céu limpo" ;;
  116) echo "Parcialmente nublado" ;;
  119) echo "Nublado" ;;
  122) echo "Encoberto" ;;
  143) echo "Névoa" ;;
  248|260) echo "Nevoeiro" ;;
  176|263) echo "Pancadas leves" ;;
  266|293|296|299) echo "Chuva leve" ;;
  353|356) echo "Pancadas" ;;
  302|308|359) echo "Chuva forte" ;;
  200|386) echo "Trovoada" ;;
  *) echo "Tempo" ;;
esac
EOF_WDESC

cat > "\${CFG}/scripts/theme-switch.sh" << 'EOF_SW'
#!/usr/bin/env bash
ARG="\${1:-kraft}"
CACHE="\${HOME}/.cache/conky"
mkdir -p "$CACHE"
case "$ARG" in
  cluster|blocks)
    echo "$ARG" > "\${CACHE}/mode.current"
    ;;
  kraft|neon|nord|paper|sage|stealth)
    echo "sidebar" > "\${CACHE}/mode.current"
    echo "$ARG" > "\${CACHE}/theme.current"
    ;;
  *)
    echo "Uso: $0 [kraft|neon|nord|paper|sage|stealth|cluster|blocks]"
    exit 1
    ;;
esac
nohup "\${HOME}/.config/conky/scripts/start-conky.sh" >/dev/null 2>&1 &
EOF_SW

echo "==> 3/5 Gravando os 6 temas, o Cluster analógico e os 4 Blocos Inferiores..."
${themeBlocks}

cat > "\${CFG}/cluster/kraft-cluster.conf" << 'EOF_CLUSTER_CONF'
${clusterConf}
EOF_CLUSTER_CONF

cat > "\${CFG}/cluster/kraft-cluster.lua" << 'EOF_CLUSTER_LUA'
${clusterLua}
EOF_CLUSTER_LUA

${blockWrites}

cat > "\${CFG}/scripts/start-conky.sh" << 'EOF_START'
${startScript}
EOF_START

cat > "\${CFG}/scripts/theme-bar.py" << 'EOF_THEME_BAR'
${themeBarPy}
EOF_THEME_BAR

chmod +x "\${CFG}/scripts/"*.sh "\${CFG}/scripts/theme-bar.py"
pkill -f "conky/scripts/theme-bar.py" >/dev/null 2>&1 || true
cp "\${CFG}/themes/${activeTheme}.conf" "\${CFG}/conky.conf"
echo "${effectiveMode}" > "\${CACHE}/mode.current"
echo "${activeTheme}" > "\${CACHE}/theme.current"

echo "==> 4/5 Pre-carregando BTC e clima de ${city}..."
"\${CFG}/scripts/btc.sh" >/dev/null 2>&1 || true
"\${CFG}/scripts/weather.sh" >/dev/null 2>&1 || true

cat > "\${AUTO}/conky.desktop" << EOF_DESKTOP
[Desktop Entry]
Type=Application
Name=Conky HUD
Comment=Conky HUD auto-dimensionado
Exec=\${CFG}/scripts/start-conky.sh
Hidden=false
NoDisplay=false
X-GNOME-Autostart-enabled=true
EOF_DESKTOP

echo "==> 5/5 Iniciando Conky HUD (modo: ${effectiveMode}, tema: ${activeTheme})..."
nohup "\${CFG}/scripts/start-conky.sh" >/dev/null 2>&1 &
echo "Instalado! Para trocar tema/modo depois use:"
echo "  ~/.config/conky/scripts/theme-switch.sh [kraft|neon|nord|paper|sage|stealth|cluster|blocks]"
`;
}
