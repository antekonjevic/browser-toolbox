import { cssToTailwind } from '#lib/markup/css-tailwind.js'

export const inputLabel = 'CSS'
export const outputLabel = 'Tailwind classes'

export const run = (input) => cssToTailwind(input)

export const examples = [
  {
    input:
      '.button {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  padding: 8px 16px;\n  font-size: 14px;\n  font-weight: 600;\n  color: #fff;\n  background-color: #2563eb;\n  border-radius: 8px;\n  cursor: pointer;\n}\n\n.button:hover {\n  background-color: #1d4ed8;\n}\n\n@media (min-width: 768px) {\n  .button {\n    padding: 10px 20px;\n  }\n}',
    output:
      '/* .button */\ninline-flex items-center gap-2 py-2 px-4 text-sm font-semibold text-white bg-[#2563eb] rounded-lg cursor-pointer hover:bg-[#1d4ed8] md:py-2.5 md:px-5',
  },
  {
    input:
      'position: absolute; top: 50%; left: 0; width: 100%; max-width: 480px; margin: 0 auto; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05)',
    output:
      'absolute top-1/2 left-0 w-full max-w-120 my-0 mx-auto shadow-[0_1px_2px_rgba(0,0,0,0.05)]',
  },
]

export const invalid = ['a { color: red', 'a { color red }']
