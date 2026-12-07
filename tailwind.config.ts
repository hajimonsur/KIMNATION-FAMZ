import type { Config } from 'tailwindcss';
const config: Config = { content: ['./app/**/*.{ts,tsx}','./components/**/*.{ts,tsx}'], theme: { extend: { colors: { ink:'#090909', panel:'#141416', lime:'#c7ff00', orange:'#ff4d00', mint:'#20d66b' }, fontFamily:{ display:['Arial Black','Arial','sans-serif'] } } }, plugins:[] };
export default config;
