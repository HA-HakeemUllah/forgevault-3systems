/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [require('../../packages/core/tailwind-preset')],
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}', '../../packages/core/src/**/*.{js,jsx}'],
};
