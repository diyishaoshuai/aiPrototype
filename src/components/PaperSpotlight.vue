<template>
  <svg class="sketch" viewBox="0 0 560 302" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <defs>
      <pattern id="graphite" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(27)">
        <path d="M1 0L.5 5" stroke-width=".9" opacity=".63"/>
      </pattern>
      <pattern id="shade" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(34)">
        <path d="M1 0V4M0 2H4" stroke-width="1.2" opacity=".72"/>
      </pattern>
      <path id="heart" d="M0 8C-20 -6 -5 -14 0 -5C8 -16 17 -4 0 8Z" stroke-width="1.65"/>
      <g id="presenter">
        <path d="M-29 39Q-29 25 -15 22L-8 20V12H8V20Q27 22 29 39Z" fill="#fff"/>
        <path d="M-30 39Q-29 25 -13 22Q-1 35 12 22Q28 25 29 39Z" fill="url(#graphite)"/>
        <path d="M-17 -2Q-18 15 -3 18Q14 19 17 -2L15 -18L-15 -19Z" fill="white"/>
        <path d="M-7 -3V0M6 -3V0M-4 8Q1 12 4 7"/>
        <path d="M-23 1C-28 -38 27 -41 22 0"/>
        <path d="M-21 -5Q-16 -6 -17 1L-17 5Q-17 10 -21 9Q-26 10 -26 2T-21 -5ZM21 -5Q16 -6 17 1L17 6Q17 10 21 9Q25 9 25 2T21 -5Z" fill="#444"/>
        <path d="M23 7Q22 14 13 14H9M-13 4L-11 2M-9 5L-7 3M9 4L11 2" stroke-width="1.3"/>
      </g>
      <g id="host-left">
        <path d="M-21 -1C-23 -29 21 -32 20 -4Q19 18 28 20Q18 28 0 25T-29 20Q-22 14 -21 -1Z" fill="url(#shade)"/>
        <use href="#presenter"/>
        <path d="M-18 -3Q-23 -23 -4 -23C11 -27 20 -16 17 -3Q8 -7 5 -16Q1 -6 -13 -6L-8 -12Z" fill="url(#shade)"/>
        <path d="M-17 -8Q-14 -17 -8 -18M10 -17L14 -9" stroke-width="1.2"/>
      </g>
      <g id="host-right">
        <use href="#presenter"/>
        <path d="M-17 -1L-22 -15L-17 -13Q-22 -20 -12 -21L-13 -25L-3 -23Q3 -29 9 -22Q18 -23 18 -15L22 -16L17 -3L8 -13L2 -9L3 -14Q-10 -8 -13 -11Z" fill="url(#shade)"/>
        <path d="M-8 -20L0 -22M7 -20Q14 -19 15 -12" stroke-width="1.3"/>
      </g>
      <g id="device">
        <path d="M-1 10Q0 -1 13 0L89 1Q101 1 101 12L102 175Q102 186 89 186L10 185Q-1 185 0 173Z" transform="translate(5 4)" fill="url(#graphite)" stroke-width=".8"/>
        <path d="M0 14Q-1 0 13 0L88 -1Q102 -1 101 14Q100 99 102 174Q102 186 87 186L13 185Q0 186 0 174Z" fill="#fff" stroke-width="2.4"/>
        <path d="M12 2L86 1M99 30L100 172Q100 184 91 184M1 152L-1 64M-3 44V59M-3 65V81M104 57V72" stroke-width=".98"/>
        <path d="M7 21L94 20L95 168L7 169Z" stroke-width="1.55"/>
        <path d="M40 10H59M37 177H63" stroke-width="2.9"/>
        <circle cx="14" cy="29" r="2.6" stroke="#c14c41" fill="#c14c41"/>
        <path d="M21 29L35 28M83 26L89 31M89 26L83 31M7 36L94 35M8 111L94 110M13 153Q13 149 18 149L52 150Q57 150 56 155Q56 160 52 160L17 161Q12 160 13 153Z" stroke-width="1.6"/>
        <path d="M15 120L46 119M15 128L56 129M15 138L35 137" stroke-width="2.4"/>
        <path d="M18 121L38 122M15 130L48 131M20 138L38 139M16 157L40 156" stroke-width=".8" opacity=".7"/>
        <circle cx="68" cy="155" r="5.4" stroke-width="1.55"/>
        <use href="#heart" transform="translate(85 155) scale(.66)"/>
      </g>
    </defs>

    <!-- Folded sheet, with the shadow drawn as hatching instead of a tinted background. -->
    <g transform="rotate(1 280 151)">
      <path d="M21 269L522 271L526 66L535 73L533 281L24 278Z" fill="url(#graphite)" stroke="none" opacity=".55"/>
      <path d="M13 272Q16 159 13 30Q216 27 488 29L527 65L526 273Q278 269 13 272Z" fill="#fff" stroke-width="1.8" stroke-dasharray="6 5"/>
      <path d="M488 29L488 68L527 65Z" fill="url(#graphite)" stroke-width="1.4"/>
      <path d="M488 69L520 71L526 66Z" fill="#333" stroke="none"/>
      <path d="M4 31H25M13 22V41M5 23L21 38M5 38L21 23M515 273L536 274M525 264V282M518 266L533 281M517 280L533 266" stroke-width="1.35"/>
    </g>
    <g transform="translate(29 66) rotate(-7 49 22)">
      <text x="53" y="14">一场 <tspan font-style="italic" font-family="Georgia,serif" font-weight="bold">PK</tspan></text>
      <text x="53" y="43">三种视角</text>
      <path d="M8 52Q56 45 101 50M17 54Q43 50 62 51" stroke="#cb4136" stroke-width="1.9"/>
      <path d="M48 67C45 100 85 105 84 88C82 77 60 96 104 101" stroke-dasharray="3 5" stroke-width="1.8"/>
      <path d="M95 94L105 101L96 107" stroke-width="2"/>
    </g>
    <path d="M97 238Q233 226 461 236L429 242L122 247Z" fill="url(#graphite)" stroke="none" opacity=".6"/>
    <path d="M100 237Q202 232 455 236M117 242L240 240M354 240L470 237" stroke-width="1" opacity=".62"/>
    <g transform="translate(144 66) rotate(-9 50 92) scale(.89)">
      <use href="#device"/>
      <use href="#host-left" transform="translate(50 70)"/>
      <use href="#heart" transform="translate(81 122) scale(.69) rotate(10)" stroke="#b33e34"/>
    </g>
    <g transform="translate(338 63) rotate(9 50 92) scale(.89)">
      <use href="#device"/>
      <use href="#host-right" transform="translate(50 70)"/>
      <use href="#heart" transform="translate(79 128) rotate(-11) scale(.75)" stroke="#b33e34"/>
    </g>
    <g class="audience">
      <g transform="translate(226 45) scale(1.08)">
        <use href="#device"/>
        <path d="M51 35L48 111M10 40H48M54 40H92" stroke-width="1.6"/>
        <use href="#host-left" transform="translate(28 83) scale(.68)"/>
        <use href="#host-right" transform="translate(72 83) scale(.68)"/>
        <path d="M37 43L64 44L67 60L35 62Z" fill="white" stroke="none"/>
        <text x="51" y="61" transform="rotate(-6 50 57)" class="pk">PK</text>
        <use href="#heart" transform="translate(81 133) rotate(12) scale(.85)" fill="url(#graphite)"/>
        <use href="#heart" transform="translate(74 118) rotate(-12) scale(.55)"/>
      </g>
    </g>
    <path d="M193 46L182 32M199 42L197 21M205 42L213 29M357 46L363 30M365 50L380 39M369 56L382 56" stroke-width="2.3"/>
    <path d="M464 93V117M452 105H476M455 97L473 114M456 113L473 97M53 209V221M47 215H59M49 211L57 219M49 219L57 211" stroke-width="1.6"/>
    <g class="pencil">
      <g transform="translate(430 256) rotate(-48)">
        <path d="M0 2L28 -6L126 -6L128 11L28 12Z" fill="url(#graphite)" opacity=".55" stroke="none" transform="translate(-3 6)"/>
        <path d="M0 1L28 -9L128 -10Q137 -11 137 0T129 9L30 10Z" fill="#fff"/>
        <path d="M0 1L11 -3L12 5Z" fill="currentColor"/>
        <path d="M28 -9L33 -4L29 1L34 5L30 10L120 9L119 4L34 5L29 1L33 -4L119 -5L119 -10Z" fill="url(#graphite)" stroke-width="1.4"/>
        <path d="M112 -9L113 9L122 9L121 -10Z" fill="url(#shade)"/>
        <path d="M123 -8H130Q135 -8 135 0Q136 7 129 7L124 7Z" fill="#d46053" stroke="none"/>
      </g>
    </g>
  </svg>
</template>

<style scoped>
.sketch {width:100%;display:block;color:#2c2c2c;overflow:visible}
text {fill:currentColor;stroke:none;text-anchor:middle;font:24px var(--pen)}
.pk {font:italic 900 22px Georgia,serif;fill:#c33830}
@media(prefers-reduced-motion:no-preference) {
  .audience,.pencil {transition:transform .22s ease-out}
  .sketch:hover .audience {transform:translateY(-5px)}
  .sketch:hover .pencil {transform:translate(-5px,3px)}
}
</style>
