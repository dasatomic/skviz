// Sopstveni crteži umesto emodžija: avatari igrača i ikone predmeta.
// Avatar se i dalje čuva i šalje kao emodži (ključ – server, iOS aplikacija i stara stanja soba ga razumeju),
// a ovde se samo crta: Ikone.avatar('🦊') → <svg>. Nepoznat ključ ostaje emodži (Ikone.av vraća tekst).
(function () {
  const L = '#2a1f17'; // linija (tamna tinta)
  const S = `stroke="${L}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
  const oko = (x, y, r = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${L}"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.4}" r="${r * 0.33}" fill="#fff"/>`;
  const obraz = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="2.2" fill="#ff8a7a" opacity=".55"/>`;
  const osmeh = (x, y, w = 5) => `<path d="M${x - w} ${y}q${w} ${w * 0.8} ${w * 2} 0" fill="none" ${S}/>`;

  const A = {
    '🦉': `<path d="M14 22 10 9l12 7M50 22l4-13-12 7" fill="#8a5a3b" ${S}/><ellipse cx="32" cy="36" rx="21" ry="23" fill="#a8714a" ${S}/>
      <ellipse cx="32" cy="45" rx="12" ry="11" fill="#e9c896"/><path d="M26 46l2 2M32 44l2 2M37 47l2 2M29 51l2 2M35 52l2 2" stroke="#a8714a" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="23" cy="29" r="9" fill="#f6e7c8" ${S}/><circle cx="41" cy="29" r="9" fill="#f6e7c8" ${S}/>${oko(23, 29, 4)}${oko(41, 29, 4)}<path d="M29 35h6l-3 6z" fill="#f2a33a" ${S}/>`,
    '🦊': `<path d="M9 8l16 12M55 8 39 20" ${S} fill="none"/><path d="M8 7 24 22 12 30zM56 7 40 22l12 8z" fill="#e8742f" ${S}/><path d="M13 13l6 8-4 4zM51 13l-6 8 4 4z" fill="#3a2a20"/>
      <path d="M8 28c0-9 11-14 24-14s24 5 24 14c0 10-10 18-24 28C18 46 8 38 8 28z" fill="#ee8236" ${S}/>
      <path d="M10 31c6 4 14 6 22 6s16-2 22-6c-3 9-11 16-22 25-11-9-19-16-22-25z" fill="#fbf1e2" ${S}/>${oko(23, 30)}${oko(41, 30)}<path d="M28.5 46.5h7l-3.5 4z" fill="${L}" ${S}/>`,
    '🐼': `<circle cx="14" cy="15" r="8" fill="${L}"/><circle cx="50" cy="15" r="8" fill="${L}"/><ellipse cx="32" cy="35" rx="24" ry="22" fill="#fbf8f2" ${S}/>
      <ellipse cx="22" cy="33" rx="6" ry="8" transform="rotate(30 22 33)" fill="${L}"/><ellipse cx="42" cy="33" rx="6" ry="8" transform="rotate(-30 42 33)" fill="${L}"/>
      <circle cx="23" cy="32" r="2.6" fill="#fff"/><circle cx="41" cy="32" r="2.6" fill="#fff"/><circle cx="23.4" cy="32" r="1.3" fill="${L}"/><circle cx="40.6" cy="32" r="1.3" fill="${L}"/>
      <ellipse cx="32" cy="42" rx="4" ry="3" fill="${L}"/>${osmeh(32, 47, 3)}${obraz(16, 43)}${obraz(48, 43)}`,
    '🐯': `<circle cx="14" cy="16" r="7" fill="#f39a3b" ${S}/><circle cx="50" cy="16" r="7" fill="#f39a3b" ${S}/><circle cx="14" cy="16" r="3" fill="#fbe3c4"/><circle cx="50" cy="16" r="3" fill="#fbe3c4"/>
      <ellipse cx="32" cy="35" rx="24" ry="21" fill="#f6a03f" ${S}/><path d="M32 14v8M26 15l2 6M38 15l-2 6M8 32h6M9 39l6-2M56 32h-6M55 39l-6-2" stroke="${L}" stroke-width="2.6" stroke-linecap="round"/>
      <ellipse cx="32" cy="45" rx="13" ry="9" fill="#fff6ea" ${S}/>${oko(23, 31)}${oko(41, 31)}<path d="M28.5 40h7l-3.5 4z" fill="#e2675a" ${S}/><path d="M32 44v3m0 0q-3 3-6 1m6-1q3 3 6 1" fill="none" ${S}/>`,
    '🦁': `<path d="M32 4l5 6 7-3 2 7 7 1-1 7 6 4-4 6 4 6-6 4 1 7-7 1-2 7-7-3-5 6-5-6-7 3-2-7-7-1 1-7-6-4 4-6-4-6 6-4-1-7 7-1 2-7 7 3z" fill="#c8662d" ${S}/>
      <circle cx="32" cy="34" r="17" fill="#f6c453" ${S}/>${oko(26, 31)}${oko(38, 31)}<path d="M28.5 38h7l-3.5 4z" fill="${L}" ${S}/><path d="M32 42q-3 4-6 2m6-2q3 4 6 2" fill="none" ${S}/>`,
    '🐸': `<circle cx="19" cy="18" r="10" fill="#6cc04a" ${S}/><circle cx="45" cy="18" r="10" fill="#6cc04a" ${S}/><circle cx="19" cy="18" r="5.5" fill="#fff"/><circle cx="45" cy="18" r="5.5" fill="#fff"/>${oko(19, 18, 3.4)}${oko(45, 18, 3.4)}
      <path d="M6 38c0-12 12-16 26-16s26 4 26 16-12 18-26 18S6 50 6 38z" fill="#7fcf57" ${S}/><path d="M16 38q16 12 32 0" fill="none" ${S}/>${obraz(13, 42)}${obraz(51, 42)}<circle cx="29" cy="31" r="1.2" fill="${L}"/><circle cx="35" cy="31" r="1.2" fill="${L}"/>`,
    '🐙': `<path d="M14 40c-6 6-8 12-4 16 3-4 6-6 9-7M24 44c-3 7-2 12 2 14 1-5 3-8 5-10M40 44c3 7 2 12-2 14-1-5-3-8-5-10M50 40c6 6 8 12 4 16-3-4-6-6-9-7" fill="#b06fd8" ${S}/>
      <path d="M10 30C10 15 20 6 32 6s22 9 22 24c0 10-8 17-22 17S10 40 10 30z" fill="#bf7fe6" ${S}/><circle cx="21" cy="17" r="3" fill="#fff" opacity=".5"/>${oko(25, 30)}${oko(39, 30)}${osmeh(32, 37, 4)}${obraz(18, 36)}${obraz(46, 36)}`,
    '🦄': `<g transform="translate(-4 -2) scale(1.1)"><path d="M30 4l6 15h-9z" fill="#ffd34d" ${S}/><path d="M29 10l5-1M28 14l7-1" stroke="${L}" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M14 22c4-6 10-8 17-6 12 3 19 13 18 26-1 10-8 16-17 16-10 0-15-5-15-11 0-4-6-6-6-12 0-5 1-9 3-13z" fill="#fdf7ff" ${S}/>
      <path d="M33 16c6-4 14-2 17 4-6-1-9 1-11 4 6 0 10 4 11 9-5-2-9-1-11 1" fill="#ff8fc8" ${S}/><path d="M38 21c4 1 7 3 8 5" stroke="#8fd3ff" stroke-width="3" stroke-linecap="round" fill="none"/>
      ${oko(27, 30)}<ellipse cx="23" cy="48" rx="6" ry="4" fill="#f6d3e6"/><circle cx="21" cy="48" r="1.3" fill="${L}"/><circle cx="26" cy="48" r="1.3" fill="${L}"/>${obraz(34, 40)}</g>`,
    '🐧': `<ellipse cx="32" cy="34" rx="23" ry="24" fill="#2e3440" ${S}/><path d="M32 18c-9-6-20-1-18 12 1 9 8 18 18 22 10-4 17-13 18-22 2-13-9-18-18-12z" fill="#fbf8f2"/>
      ${oko(25, 28)}${oko(39, 28)}<path d="M26 35h12l-6 6z" fill="#f2a33a" ${S}/>${obraz(19, 37)}${obraz(45, 37)}`,
    '🐨': `<circle cx="12" cy="22" r="10" fill="#a7adb7" ${S}/><circle cx="52" cy="22" r="10" fill="#a7adb7" ${S}/><circle cx="12" cy="22" r="5" fill="#f2c8d0"/><circle cx="52" cy="22" r="5" fill="#f2c8d0"/>
      <ellipse cx="32" cy="35" rx="20" ry="20" fill="#b8bec7" ${S}/>${oko(24, 31, 2.6)}${oko(40, 31, 2.6)}<ellipse cx="32" cy="39" rx="5.5" ry="7" fill="${L}"/><path d="M27 51q5 3 10 0" fill="none" ${S}/>`,
    '🐵': `<circle cx="10" cy="32" r="7" fill="#b9784a" ${S}/><circle cx="54" cy="32" r="7" fill="#b9784a" ${S}/><circle cx="10" cy="32" r="3" fill="#f2cfa3"/><circle cx="54" cy="32" r="3" fill="#f2cfa3"/>
      <circle cx="32" cy="32" r="22" fill="#a86b40" ${S}/><path d="M18 30c0-6 6-9 14-6 8-3 14 0 14 6 4 4 4 10 0 15-3 5-8 7-14 7s-11-2-14-7c-4-5-4-11 0-15z" fill="#f2cfa3" ${S}/>
      ${oko(25, 30)}${oko(39, 30)}<circle cx="30" cy="39" r="1.2" fill="${L}"/><circle cx="34" cy="39" r="1.2" fill="${L}"/>${osmeh(32, 44, 5)}`,
    '🐶': `<ellipse cx="32" cy="34" rx="20" ry="20" fill="#f1d3a1" ${S}/><path d="M14 18c-6 2-9 12-7 22 1 5 7 4 9 0 3-6 3-13 4-19z" fill="#9a5f3a" ${S}/><path d="M50 18c6 2 9 12 7 22-1 5-7 4-9 0-3-6-3-13-4-19z" fill="#9a5f3a" ${S}/>
      <path d="M36 18c6 0 10 4 10 10 0 3-3 5-6 4-4-1-5-6-4-14z" fill="#d8a46a"/>${oko(25, 31)}${oko(40, 31)}<ellipse cx="32" cy="40" rx="4.5" ry="3.4" fill="${L}"/><path d="M32 43v3m0 0q-3 3-6 0m6 0q3 3 6 0" fill="none" ${S}/><path d="M30 47q2 6 4 0" fill="#ff7f7f" ${S}/>`,
    '🐱': `<path d="M10 28 12 6l14 12M54 28 52 6 38 18" fill="#f2a65a" ${S}/><path d="M14 13l1 9 6-3zM50 13l-1 9-6-3z" fill="#ffc9b8"/>
      <ellipse cx="32" cy="36" rx="23" ry="20" fill="#f6b066" ${S}/><path d="M32 17v6M27 18l1 5M37 18l-1 5" stroke="#d07a33" stroke-width="2.6" stroke-linecap="round"/>
      ${oko(23, 34)}${oko(41, 34)}<path d="M29.5 40h5l-2.5 3z" fill="#e2675a" ${S}/><path d="M32 43q-3 3-5 1m5-1q3 3 5 1M6 38l10 1M6 44l10-2M58 38l-10 1M58 44l-10-2" fill="none" stroke="${L}" stroke-width="1.8" stroke-linecap="round"/>`,
    '🐰': `<path d="M20 30c-6-10-7-22-2-26 5-2 9 8 9 22z" fill="#fbf8f2" ${S}/><path d="M44 30c6-10 7-22 2-26-5-2-9 8-9 22z" fill="#fbf8f2" ${S}/><path d="M20 22c-2-6-2-12 0-14 2 2 3 8 3 14z" fill="#ffc0cf"/><path d="M44 22c2-6 2-12 0-14-2 2-3 8-3 14z" fill="#ffc0cf"/>
      <ellipse cx="32" cy="40" rx="20" ry="18" fill="#fbf8f2" ${S}/>${oko(25, 38)}${oko(39, 38)}<path d="M29.5 44h5l-2.5 3z" fill="#ff8fa8" ${S}/><path d="M32 47v2m-3 0h6v4h-6z" fill="#fff" ${S}/>${obraz(19, 46)}${obraz(45, 46)}`,
    '🦖': `<path d="M24 10l4-6 4 6 5-5 3 7 5-3 1 7" fill="#f2a33a" ${S}/><path d="M12 28c0-12 9-19 22-19 12 0 22 8 22 20 0 6-3 10-8 12l-1 9c-8 3-21 3-29-2-4-4-6-11-6-20z" fill="#6fc06a" ${S}/>
      <path d="M22 44h26l-2 5-3-4-3 5-3-5-3 5-3-5-3 4z" fill="#fff" ${S}/>${oko(38, 25, 3.4)}<circle cx="50" cy="30" r="1.4" fill="${L}"/><circle cx="20" cy="22" r="2.4" fill="#4fa04e"/><circle cx="16" cy="31" r="2" fill="#4fa04e"/><circle cx="25" cy="16" r="1.8" fill="#4fa04e"/>`,
    '🐢': `<path d="M6 42c0-16 11-26 24-26s22 10 22 26z" fill="#5ba65a" ${S}/><path d="M18 42l3-12 9-6 9 6 3 12M21 30h18M30 24v-8" fill="none" stroke="#3d7d3e" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M4 42h50" ${S}/><path d="M12 42l-2 8h8l1-8M36 42l1 8h8l-2-8" fill="#9bd36a" ${S}/><path d="M48 38c0-8 4-13 9-13 4 0 6 4 6 9s-3 8-8 8z" fill="#9bd36a" ${S}/>${oko(57, 31, 2.4)}<path d="M57 37q2 1 4-1" fill="none" stroke="${L}" stroke-width="1.8" stroke-linecap="round"/>`,
    '🦋': `<path d="M31 30C25 16 13 8 7 12c-5 4 0 16 8 19-6 3-8 12-3 16s14-1 19-12z" fill="#ff8a3d" ${S}/><path d="M33 30c6-14 18-22 24-18 5 4 0 16-8 19 6 3 8 12 3 16s-14-1-19-12z" fill="#ff8a3d" ${S}/>
      <circle cx="16" cy="20" r="3.5" fill="#fff4d6"/><circle cx="48" cy="20" r="3.5" fill="#fff4d6"/><circle cx="17" cy="40" r="2.5" fill="#3a6fd8"/><circle cx="47" cy="40" r="2.5" fill="#3a6fd8"/>
      <rect x="29" y="18" width="6" height="30" rx="3" fill="${L}"/><path d="M30 18c-2-6-5-9-8-10M34 18c2-6 5-9 8-10" fill="none" stroke="${L}" stroke-width="2" stroke-linecap="round"/>`,
    '🐝': `<ellipse cx="20" cy="18" rx="9" ry="12" transform="rotate(-30 20 18)" fill="#dff3ff" ${S}/><ellipse cx="44" cy="18" rx="9" ry="12" transform="rotate(30 44 18)" fill="#dff3ff" ${S}/>
      <ellipse cx="32" cy="38" rx="20" ry="18" fill="#ffcf3f" ${S}/><path d="M16 30h32M13 40h38M16 50h32" stroke="${L}" stroke-width="5" stroke-linecap="round"/><ellipse cx="32" cy="38" rx="20" ry="18" fill="none" ${S}/>
      <circle cx="25" cy="35" r="5" fill="#ffcf3f"/><circle cx="39" cy="35" r="5" fill="#ffcf3f"/>${oko(25, 35, 2.6)}${oko(39, 35, 2.6)}`,
    '🦈': `<path d="M30 6c4 8 6 14 6 18H22c3-6 6-12 8-18z" fill="#6f8ea8" ${S}/><path d="M4 38c4-12 16-18 30-18 12 0 22 6 26 14-4 12-16 18-30 18C18 52 8 46 4 38z" fill="#7d9db8" ${S}/>
      <path d="M8 40c8 8 32 10 48-4-4 10-14 16-26 16-10 0-18-4-22-12z" fill="#eef4f8" ${S}/><path d="M18 42l3 4 3-4 3 4 3-4 3 4 3-4 3 4 3-4" fill="none" stroke="${L}" stroke-width="1.8" stroke-linejoin="round"/>${oko(42, 31, 2.8)}<path d="M28 30v6M24 30v6" stroke="#5a7891" stroke-width="2" stroke-linecap="round"/>`,
    '🐳': `<path d="M24 14c-2-6 2-10 2-10M24 14c2-6 7-8 7-8M24 14c-4-4-9-4-9-4" fill="none" stroke="#6cc3f0" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M4 36c0-12 10-20 24-20 14 0 22 9 22 20l8-8c3 0 4 3 2 6l-6 8 6 6c1 3-1 5-4 4l-8-6c-4 6-12 10-22 10C12 56 4 48 4 36z" fill="#4c9be0" ${S}/>
      <path d="M6 42c6 8 18 12 30 10 6-1 10-4 14-8-4 8-12 12-22 12-11 0-18-5-22-14z" fill="#d9eefc" ${S}/>${oko(20, 34)}${obraz(26, 40)}`,
    '🌻': `<g fill="#ffcf3f" ${S}>${[0, 45, 90, 135, 180, 225, 270, 315].map((u) => `<ellipse cx="32" cy="12" rx="6" ry="10" transform="rotate(${u} 32 32)"/>`).join('')}</g>
      <circle cx="32" cy="32" r="13" fill="#8a5a3b" ${S}/><circle cx="27" cy="29" r="1.2" fill="#d6a46c"/><circle cx="36" cy="27" r="1.2" fill="#d6a46c"/><circle cx="32" cy="38" r="1.2" fill="#d6a46c"/>${oko(27, 31, 2.4)}${oko(37, 31, 2.4)}${osmeh(32, 36, 3.5)}`,
    '🚀': `<g transform="rotate(40 32 32)"><path d="M26 46l-8 8 2-12zM38 46l8 8-2-12z" fill="#e2563d" ${S}/><path d="M32 4c10 8 12 22 9 42H23C20 26 22 12 32 4z" fill="#f4efe6" ${S}/>
      <path d="M26 14c3-4 9-4 12 0-2-4-4-7-6-9-2 2-4 5-6 9z" fill="#e2563d" ${S}/><circle cx="32" cy="24" r="5.5" fill="#6cc3f0" ${S}/><circle cx="30.5" cy="22.5" r="1.6" fill="#fff"/>
      <path d="M26 48c0 6 3 10 6 13 3-3 6-7 6-13z" fill="#ffcf3f" ${S}/><path d="M30 49c0 3 1 5 2 7 1-2 2-4 2-7z" fill="#ff8a3d"/></g>`,
    '⚽': (() => {
      const t = (r, u) => `${(32 + r * Math.cos(u * Math.PI / 180)).toFixed(1)} ${(32 + r * Math.sin(u * Math.PI / 180)).toFixed(1)}`;
      const K = [0, 1, 2, 3, 4];
      const pet = K.map((k) => t(10, -90 + 72 * k)).join(' ');
      // od temena srednjeg petougla linije ka ivici se račvaju ka zakrpama (šestouglovi između)
      const linije = K.map((k) => { const v = -90 + 72 * k; return `M${t(10, v)}L${t(17, v)}L${t(21, v + 26)}M${t(17, v)}L${t(21, v - 26)}`; }).join('');
      const zakrpe = K.map((k) => { const u = -54 + 72 * k; return `<path d="M${t(21, u - 10)}L${t(21, u + 10)}L${t(25, u + 15)}A25 25 0 0 0 ${t(25, u - 15)}Z" fill="${L}"/>`; }).join('');
      return `<circle cx="32" cy="32" r="25" fill="#fbf8f2"/>${zakrpe}<polygon points="${pet}" fill="${L}"/><path d="${linije}" fill="none" stroke="${L}" stroke-width="2" stroke-linejoin="round"/><circle cx="32" cy="32" r="25" fill="none" ${S}/>`;
    })(),
    '🎸': `<g transform="rotate(35 32 32)"><rect x="29" y="2" width="6" height="30" rx="1" fill="#8a5a3b" ${S}/><path d="M27 2h10v7H27z" fill="${L}"/>
      <path d="M32 28c-8 0-12 4-11 9 1 3-4 4-4 10 0 8 7 14 15 14s15-6 15-14c0-6-5-7-4-10 1-5-3-9-11-9z" fill="#e2563d" ${S}/><circle cx="32" cy="42" r="4.5" fill="${L}"/><rect x="27" y="51" width="10" height="3" rx="1" fill="#f4efe6" ${S}/>
      <path d="M31 10v36M33 10v36" stroke="#f4efe6" stroke-width=".9"/></g>`,
    '👑': `<path d="M8 22l10 10 14-18 14 18 10-10-4 28H12z" fill="#ffcf3f" ${S}/><rect x="11" y="48" width="42" height="8" rx="2" fill="#f2a33a" ${S}/>
      <circle cx="8" cy="21" r="3.5" fill="#ffcf3f" ${S}/><circle cx="32" cy="12" r="3.5" fill="#ffcf3f" ${S}/><circle cx="56" cy="21" r="3.5" fill="#ffcf3f" ${S}/>
      <circle cx="32" cy="38" r="4.5" fill="#e2563d" ${S}/><circle cx="19" cy="41" r="3" fill="#4c9be0" ${S}/><circle cx="45" cy="41" r="3" fill="#6fc06a" ${S}/>`,
    '🧙': `<path d="M30 3c-6 8-12 18-16 26h34C42 22 36 10 30 3z" fill="#6b4fc8" ${S}/><path d="M28 13l1.5 3 3 .4-2.2 2 .6 3-2.9-1.5-2.9 1.5.6-3-2.2-2 3-.4zM37 22l1 2 2 .3-1.5 1.4.4 2-1.9-1-1.9 1 .4-2-1.5-1.4 2-.3z" fill="#ffcf3f"/>
      <path d="M8 30h48c0 3-2 5-5 5H13c-3 0-5-2-5-5z" fill="#5a3fb0" ${S}/><path d="M17 35h30v4c0 6-7 9-15 9s-15-3-15-9z" fill="#f6cfa8" ${S}/>
      <path d="M16 41c2 8 8 19 16 21 8-2 14-13 16-21-6 4-26 4-32 0z" fill="#f4efe6" ${S}/>${oko(25, 39, 2.4)}${oko(39, 39, 2.4)}<path d="M26 45q6-3 12 0" fill="none" ${S}/>`,
    '🦸': `<path d="M14 30c-6 10-8 22-6 30h48c2-8 0-20-6-30z" fill="#e2563d" ${S}/><circle cx="32" cy="28" r="17" fill="#f6cfa8" ${S}/><path d="M15 26c2-12 9-16 17-16 9 0 15 5 17 15-6-6-12-6-17-6-6 0-12 2-17 7z" fill="#3a2a20" ${S}/>
      <path d="M15 27c4 0 8-1 17-1s13 1 17 1c0 4-2 7-5 7-4 0-6-3-12-3s-8 3-12 3c-3 0-5-3-5-7z" fill="#3a6fd8" ${S}/><circle cx="25" cy="29" r="2.4" fill="#fff"/><circle cx="39" cy="29" r="2.4" fill="#fff"/>${osmeh(32, 38, 4)}`,
    '🤖': `<path d="M32 4v8" ${S}/><circle cx="32" cy="5" r="3.5" fill="#e2563d" ${S}/><rect x="4" y="26" width="6" height="14" rx="3" fill="#8ea4b8" ${S}/><rect x="54" y="26" width="6" height="14" rx="3" fill="#8ea4b8" ${S}/>
      <rect x="9" y="12" width="46" height="42" rx="10" fill="#b8c8d6" ${S}/><rect x="15" y="19" width="34" height="20" rx="6" fill="#2a3a4a" ${S}/>
      <circle cx="25" cy="29" r="4" fill="#6cf0c2"/><circle cx="39" cy="29" r="4" fill="#6cf0c2"/><rect x="21" y="44" width="22" height="5" rx="2" fill="#f4efe6" ${S}/><path d="M28 44v5M36 44v5" stroke="${L}" stroke-width="1.8"/>`,
    '👽': `<path d="M32 4C17 4 8 14 8 27c0 15 14 30 24 33 10-3 24-18 24-33C56 14 47 4 32 4z" fill="#8ed36a" ${S}/>
      <path d="M14 30c0-6 5-8 10-6 4 2 5 7 4 11-6 1-14-1-14-5zM50 30c0-6-5-8-10-6-4 2-5 7-4 11 6 1 14-1 14-5z" fill="${L}"/><ellipse cx="20" cy="27" rx="2.4" ry="1.4" fill="#fff" opacity=".8"/><ellipse cx="44" cy="27" rx="2.4" ry="1.4" fill="#fff" opacity=".8"/>
      <path d="M28 46q4 2 8 0" fill="none" ${S}/>`,
    '🍕': `<path d="M8 12c16-8 32-8 48 0L32 60z" fill="#ffd666" ${S}/><path d="M6 10c17-9 35-9 52 0l-3 7C39 9 25 9 9 17z" fill="#d9893f" ${S}/>
      <circle cx="24" cy="24" r="5" fill="#e2563d" ${S}/><circle cx="40" cy="26" r="4.5" fill="#e2563d" ${S}/><circle cx="32" cy="40" r="4.5" fill="#e2563d" ${S}/>
      <path d="M20 34l2 2M42 38l-1 2M30 21l2 1" stroke="#5ba65a" stroke-width="3" stroke-linecap="round"/>`,
    '🌈': `<path d="M4 46a28 28 0 0 1 56 0" fill="none" stroke="#e2563d" stroke-width="6"/><path d="M10 46a22 22 0 0 1 44 0" fill="none" stroke="#ffcf3f" stroke-width="6"/>
      <path d="M16 46a16 16 0 0 1 32 0" fill="none" stroke="#6fc06a" stroke-width="6"/><path d="M22 46a10 10 0 0 1 20 0" fill="none" stroke="#4c9be0" stroke-width="6"/>
      <path d="M2 54c0-5 4-8 8-7 1-4 6-6 9-3 4 0 6 3 6 6 0 3-2 5-5 5H6c-3 0-4-0-4-1zM62 54c0-5-4-8-8-7-1-4-6-6-9-3-4 0-6 3-6 6 0 3 2 5 5 5h14c3 0 4 0 4-1z" fill="#fbf8f2" ${S}/>`,
    '⭐': `<path d="M32 4l8 17 18 2-13 13 4 19-17-9-17 9 4-19L6 23l18-2z" fill="#ffcf3f" ${S}/>${oko(26, 30, 2.6)}${oko(38, 30, 2.6)}${osmeh(32, 36, 3.5)}${obraz(21, 36)}${obraz(43, 36)}`,
  };

  // ikone predmeta (ključ: emodži iz kviz.json → „ikona“); linija u boji teksta, ispuna u tonu
  const T = 'stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
  const P1 = '#ffcf3f', P2 = '#ff6b4a', P3 = '#43c6b4', P4 = '#8fb8ff';
  const svet = `<circle cx="24" cy="24" r="17" fill="${P3}" fill-opacity=".35" ${T}/><path d="M7 24h34M24 7c-6 5-8 11-8 17s2 12 8 17c6-5 8-11 8-17s-2-12-8-17" fill="none" ${T}/>`;
  const knjiga = `<path d="M24 12c-5-3-11-4-17-3v28c6-1 12 0 17 3 5-3 11-4 17-3V9c-6-1-12 0-17 3z" fill="${P2}" fill-opacity=".35" ${T}/><path d="M24 12v28" ${T}/>`;
  const tikvica = `<path d="M19 6h10M20 6v12L9 37c-2 4 0 6 4 6h22c4 0 6-2 4-6L28 18V6" fill="none" ${T}/><path d="M13 32h22l3 5c1 3 0 4-3 4H13c-3 0-4-1-3-4z" fill="${P3}" fill-opacity=".6"/><circle cx="21" cy="28" r="1.6" fill="currentColor"/><circle cx="27" cy="24" r="1.2" fill="currentColor"/>`;
  const kosmos = `<circle cx="24" cy="24" r="10" fill="${P1}" fill-opacity=".5" ${T}/><ellipse cx="24" cy="24" rx="20" ry="7" transform="rotate(-20 24 24)" fill="none" ${T}/>`;
  const mikroskop = `<path d="M8 43h30M14 43v-4h16v4" fill="none" ${T}/><path d="M20 4h8v6h-8z" fill="none" ${T}/><path d="M19 10h10l-2 16h-6z" fill="${P3}" fill-opacity=".45" ${T}/><path d="M22 26v4h4v-4M12 33h24" fill="none" ${T}/><path d="M33 33c5-3 7-9 6-14-1-5-5-8-10-9" fill="none" ${T}/>`;
  const I = {
    '🌍': svet,
    '📐': `<path d="M8 40V8l32 32z" fill="${P1}" fill-opacity=".4" ${T}/><path d="M15 33V24l9 9z" fill="none" ${T}/><path d="M8 16h4M8 24h4M8 32h4M16 40v-4M24 40v-4M32 40v-4" ${T}/>`,
    '✏️': `<path d="M30 8l10 10-22 22H8V30z" fill="${P1}" fill-opacity=".45" ${T}/><path d="M26 12l10 10M8 30l10 10" ${T}/><path d="M8 34v6h6z" fill="currentColor"/>`,
    '📚': knjiga,
    '✍️': `<path d="M24 4l9 14-9 26-9-26z" fill="${P4}" fill-opacity=".45" ${T}/><path d="M24 44V26" ${T}/><circle cx="24" cy="23" r="3" fill="none" ${T}/><path d="M15 18h18" ${T}/>`,
    '⚡': `<path d="M28 4L10 27h12l-4 17 20-24H26z" fill="${P1}" fill-opacity=".55" ${T}/>`,
    '🧲': `<path d="M8 22a16 16 0 0 0 32 0V8h-9v14a7 7 0 0 1-14 0V8H8z" fill="${P2}" fill-opacity=".4" ${T}/><path d="M8 15h9M31 15h9" ${T}/>`,
    '🚀': `<path d="M24 4c8 6 10 17 7 28H17C14 21 16 10 24 4z" fill="${P4}" fill-opacity=".4" ${T}/><circle cx="24" cy="17" r="4" fill="none" ${T}/><path d="M17 26l-6 6 1 6 6-6M31 26l6 6-1 6-6-6M20 36c0 4 2 6 4 8 2-2 4-4 4-8" fill="none" ${T}/>`,
    '💡': `<path d="M17 32c0-5-6-8-6-16a13 13 0 0 1 26 0c0 8-6 11-6 16z" fill="${P1}" fill-opacity=".5" ${T}/><path d="M18 37h12M20 42h8M24 32v-9l-4-3M24 23l4-3" fill="none" ${T}/>`,
    '🧮': `<rect x="7" y="6" width="34" height="36" rx="4" fill="none" ${T}/><path d="M7 17h34M7 29h34" ${T}/><g fill="${P2}" ${T} stroke-width="1.8"><circle cx="14" cy="11.5" r="2.6"/><circle cx="21" cy="11.5" r="2.6"/><circle cx="31" cy="23" r="2.6"/><circle cx="17" cy="23" r="2.6"/><circle cx="24" cy="35" r="2.6"/><circle cx="34" cy="35" r="2.6"/></g>`,
    '🧪': tikvica,
    '⚗️': tikvica,
    '🥽': `<path d="M4 22c0-5 4-7 9-7h22c5 0 9 2 9 7v6c0 5-4 8-9 8-5 0-7-5-11-5s-6 5-11 5c-5 0-9-3-9-8z" fill="${P3}" fill-opacity=".4" ${T}/><path d="M24 15v6" ${T}/>`,
    '🧬': `<path d="M14 4c0 12 20 16 20 28 0 6-4 10-4 12M34 4c0 12-20 16-20 28 0 6 4 10 4 12" fill="none" ${T}/><path d="M17 11h14M16 19h16M17 33h14M20 40h8" stroke="${P2}" stroke-width="2.4" stroke-linecap="round"/>`,
    '🦠': `<circle cx="24" cy="24" r="13" fill="${P3}" fill-opacity=".4" ${T}/><path d="M24 11V5M24 43v-6M11 24H5M43 24h-6M15 15l-4-4M37 37l-4-4M33 15l4-4M11 37l4-4" ${T}/><circle cx="20" cy="21" r="2.4" fill="currentColor"/><circle cx="28" cy="28" r="3" fill="none" ${T}/>`,
    '🔬': mikroskop,
    '🧠': `<path d="M24 10c-2-4-10-4-11 1-5 0-7 6-4 9-3 3-2 9 2 10 0 5 6 8 10 5 1 2 2 3 3 3V10zM24 10c2-4 10-4 11 1 5 0 7 6 4 9 3 3 2 9-2 10 0 5-6 8-10 5-1 2-2 3-3 3" fill="${P2}" fill-opacity=".35" ${T}/><path d="M17 20c2 0 4 1 4 4M31 20c-2 0-4 1-4 4M16 30c2-1 4 0 5 2M32 30c-2-1-4 0-5 2" fill="none" ${T}/>`,
    '🫀': `<path d="M24 42C10 32 5 24 5 16c0-6 5-10 10-10 4 0 7 2 9 6 2-4 5-6 9-6 5 0 10 4 10 10 0 8-5 16-19 26z" fill="${P2}" fill-opacity=".5" ${T}/><path d="M10 22h8l3-6 4 12 3-6h10" fill="none" ${T}/>`,
    '🌋': `<path d="M4 42l12-20h16l12 20z" fill="${P2}" fill-opacity=".35" ${T}/><path d="M16 22l3 5 3-3 3 4 4-3 3-3M24 18c-2-4 0-8 3-10M20 16c-3-2-4-6-2-9M29 17c3-3 7-3 9-1" fill="none" ${T}/>`,
    '🗺️': `<path d="M4 10l13-4 14 4 13-4v32l-13 4-14-4-13 4z" fill="${P3}" fill-opacity=".3" ${T}/><path d="M17 6v32M31 10v32" ${T}/><path d="M9 26c4-4 6 4 10 0s7 4 10 0 6 4 10 0" fill="none" stroke="${P2}" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="1 4"/>`,
    '🇷🇸': `<path d="M6 8h36v32H6z" fill="none" ${T}/><path d="M7 9h34v10H7z" fill="${P2}" fill-opacity=".8"/><path d="M7 19h34v10H7z" fill="${P4}" fill-opacity=".7"/><path d="M14 16h8v8c0 4-4 6-4 6s-4-2-4-6z" fill="${P1}" ${T} stroke-width="1.8"/>`,
    '🏺': `<path d="M17 6h14M19 6v6c-6 4-10 10-10 17 0 7 5 12 9 15h12c4-3 9-8 9-15 0-7-4-13-10-17V6" fill="${P2}" fill-opacity=".35" ${T}/><path d="M19 12c-5-2-9 1-9 6M29 12c5-2 9 1 9 6M12 26h24M13 32h22" fill="none" ${T}/>`,
    '🏰': `<path d="M6 42V16h6v5h5v-5h6v5h2v-5h6v5h5v-5h6v26z" fill="${P4}" fill-opacity=".35" ${T}/><path d="M19 42v-9a5 5 0 0 1 10 0v9M24 4v12M24 4l8 3-8 3" fill="none" ${T}/>`,
    '⚔️': `<path d="M8 8l22 22M40 8L18 30" ${T}/><path d="M8 8h7l23 23-3 3L12 11zM40 8h-7L10 31l3 3 23-23z" fill="${P4}" fill-opacity=".35"/><path d="M26 34l8-8M14 26l8 8M34 34l6 6M14 34l-6 6" ${T}/>`,
    '📜': `<path d="M12 8h26c-3 0-4 3-4 6v24c0 3-2 6-6 6H8c3 0 4-3 4-6z" fill="${P1}" fill-opacity=".35" ${T}/><path d="M38 8c3 0 4 2 4 4s-1 4-4 4h-4M18 16h10M18 22h10M18 28h8" fill="none" ${T}/>`,
    '🦅': `<path d="M8 6h32v18c0 10-7 16-16 19C15 40 8 34 8 24z" fill="${P2}" fill-opacity=".45" ${T}/><path d="M24 9v30M11 21h26" ${T}/><path d="M19 14a3 3 0 1 0 0 4M29 14a3 3 0 1 1 0 4M19 25a3 3 0 1 0 0 4M29 25a3 3 0 1 1 0 4" fill="none" ${T} stroke-width="2"/>`,
    '⛪': `<path d="M24 3v8M20 7h8M10 42V26l14-12 14 12v16z" fill="none" ${T}/><path d="M16 26c0-5 4-9 8-9s8 4 8 9" fill="${P1}" fill-opacity=".45" ${T}/><path d="M10 26h28M20 42v-8a4 4 0 0 1 8 0v8M4 42h40" fill="none" ${T}/>`,
    '🏛️': `<path d="M6 16L24 6l18 10z" fill="${P1}" fill-opacity=".4" ${T}/><path d="M8 20h32M11 20v16M19 20v16M29 20v16M37 20v16M6 40h36M8 36h32" fill="none" ${T}/>`,
    '🎨': `<path d="M24 5C12 5 4 13 4 23c0 10 8 19 18 19 3 0 4-2 3-4-1-3 0-5 3-5h6c6 0 10-4 10-10C44 13 35 5 24 5z" fill="${P1}" fill-opacity=".3" ${T}/><circle cx="14" cy="22" r="3" fill="${P2}"/><circle cx="20" cy="13" r="3" fill="${P3}"/><circle cx="31" cy="13" r="3" fill="${P4}"/><circle cx="36" cy="22" r="3" fill="${P1}"/>`,
    '🎼': `<path d="M18 36V10l22-5v26" fill="none" ${T}/><ellipse cx="13" cy="36" rx="6" ry="4.5" fill="${P2}" fill-opacity=".6" ${T}/><ellipse cx="35" cy="31" rx="6" ry="4.5" fill="${P2}" fill-opacity=".6" ${T}/><path d="M18 17l22-5" ${T}/>`,
    '⚽': `<circle cx="24" cy="24" r="18" fill="none" ${T}/><path d="M24 16l7 5-3 8h-8l-3-8z" fill="currentColor"/><path d="M24 16V6M31 21l9-3M28 29l5 8M20 29l-5 8M17 21l-9-3" ${T}/>`,
    '🏀': `<circle cx="24" cy="24" r="18" fill="${P2}" fill-opacity=".45" ${T}/><path d="M6 24h36M24 6v36M11 11c6 6 6 20 0 26M37 11c-6 6-6 20 0 26" fill="none" ${T}/>`,
    '🏅': `<path d="M14 4l6 14M34 4l-6 14M20 4l4 9 4-9" fill="none" ${T}/><circle cx="24" cy="30" r="12" fill="${P1}" fill-opacity=".5" ${T}/><path d="M24 24l2 4 4 .5-3 3 .8 4-3.8-2-3.8 2 .8-4-3-3 4-.5z" fill="currentColor"/>`,
    '🏆': `<path d="M14 6h20v12c0 7-4 12-10 12s-10-5-10-12z" fill="${P1}" fill-opacity=".5" ${T}/><path d="M14 10H7c0 6 3 10 8 11M34 10h7c0 6-3 10-8 11M24 30v6M16 42h16M18 42l2-6h8l2 6" fill="none" ${T}/>`,
    '🎬': `<path d="M6 20h36v20H6z" fill="${P4}" fill-opacity=".3" ${T}/><path d="M6 20l-1-7 35-6 2 7z" fill="none" ${T}/><path d="M12 12l5 6M21 10l5 6M30 9l5 6" ${T}/><path d="M20 26v9l8-4.5z" fill="currentColor"/>`,
    '🚧': `<path d="M18 4h12M20 4v12L8 36c-2 4 0 7 4 7h24c4 0 6-3 4-7L28 16V4" fill="none" ${T}/><path d="M24 24l2 4h4l-3 3 1 4-4-2-4 2 1-4-3-3h4z" fill="${P1}"/>`,
    '🦀': `<ellipse cx="24" cy="28" rx="13" ry="9" fill="${P2}" fill-opacity=".5" ${T}/><path d="M11 26l-6-6M37 26l6-6M12 32l-7 3M36 32l7 3M14 36l-5 5M34 36l5 5M20 19v-5M28 19v-5" fill="none" ${T}/><path d="M5 20c-3-4-1-9 4-10l-1 5 5-2c0 5-3 8-8 7zM43 20c3-4 1-9-4-10l1 5-5-2c0 5 3 8 8 7z" fill="none" ${T}/>`,
    '🦉': `<path d="M12 14l-2-8 8 4M36 14l2-8-8 4" fill="none" ${T}/><ellipse cx="24" cy="26" rx="14" ry="16" fill="${P1}" fill-opacity=".3" ${T}/><circle cx="18" cy="21" r="5" fill="none" ${T}/><circle cx="30" cy="21" r="5" fill="none" ${T}/><circle cx="18" cy="21" r="1.8" fill="currentColor"/><circle cx="30" cy="21" r="1.8" fill="currentColor"/><path d="M22 27l2 3 2-3z" fill="currentColor"/>`,
  };


  // male ikone menija (linija u boji teksta)
  const U = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"';
  const UI = {
    meni: `<path d="M5 7.5h14M5 12.5h10M5 17.5h14" ${U} stroke-width="2.6"/>`,
    zvuk: `<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" ${U}/><path d="M15.5 9c1.2 1.6 1.2 4.4 0 6M18 6.5c2.6 3 2.6 8 0 11" ${U}/>`,
    tiho: `<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" ${U}/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5" ${U}/>`,
    stop: `<rect x="5.5" y="5.5" width="13" height="13" rx="3" ${U}/>`,
    zavrsi: `<path d="M6 5.5l9 6.5-9 6.5z" ${U}/><path d="M18.5 5.5v13" ${U}/>`,
    preskoci: `<path d="M4 6l7 6-7 6zM12 6l7 6-7 6z" ${U}/>`,
    zastava: `<path d="M6 21V4M6 4.5c4-2 7 2 12 0v9c-5 2-8-2-12 0" ${U}/>`,
    ok: `<path d="M5 12.5l4.5 4.5L19 7" ${U}/>`,
    pehar: `<path d="M7 4h10v5a5 5 0 0 1-10 0z" ${U}/><path d="M7 6H4c0 3 1.5 5 4 5.5M17 6h3c0 3-1.5 5-4 5.5M12 14v3M8 20h8M9 20l1-3h4l1 3" ${U}/>`,
    sijalica: `<path d="M9 16c0-2.5-3-4-3-8a6 6 0 0 1 12 0c0 4-3 5.5-3 8z" ${U}/><path d="M9.5 19h5M10.5 21.5h3" ${U}/>`,
    plamen: `<path d="M12 21c-4 0-6.5-2.6-6.5-6 0-4 3.5-5.5 3.5-10 3 1.5 4.5 4 4.5 6 1-1 1.5-2 1.5-3.5 2 1.5 3.5 4 3.5 7.5 0 3.4-2.5 6-6.5 6z" ${U}/>`,
    telefon: `<rect x="6.5" y="2.5" width="11" height="19" rx="2.5" ${U}/><path d="M12 7.5v6M9.5 11l2.5 2.5 2.5-2.5M10.5 18.2h3" ${U}/>`,
    izlaz: `<path d="M14 5h4v14h-4M10 8l-4 4 4 4M6 12h9" ${U}/>`,
  };

  const omot = (vb, sadrzaj, klasa) => `<svg class="${klasa}" viewBox="${vb}" aria-hidden="true" focusable="false">${sadrzaj}</svg>`;
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // emodži sa varijantom (U+FE0F) i bez nje se tretiraju isto
  const kljuc = (e) => String(e ?? '').replace(/️/g, '');
  const nadji = (M, e) => M[e] || M[kljuc(e)] || Object.entries(M).find(([k]) => kljuc(k) === kljuc(e))?.[1];

  window.Ikone = {
    AVATARI: Object.keys(A),
    imaAvatar: (e) => !!nadji(A, e),
    // HTML avatara (crtež ili, za nepoznat ključ, sam emodži)
    av(e) {
      const s = nadji(A, e);
      return s ? omot('0 0 64 64', s, 'ava') : `<span class="ava-emodzi">${esc(e)}</span>`;
    },
    ui: (ime) => (UI[ime] ? omot('0 0 24 24', UI[ime], 'iku') : ''),
    // HTML ikone predmeta
    ik(e) {
      const s = nadji(I, e);
      return s ? omot('0 0 48 48', s, 'ikp') : esc(e || '');
    },
    // za crtanje na platnu (raptori, trojka…): Image sa crtežom avatara ili null
    slika(e) {
      const s = nadji(A, e);
      if (!s) return null;
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128">${s}</svg>`);
      return img;
    },
  };
})();
