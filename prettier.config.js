/**
 * @type {import("prettier").Config}
 * Need to restart IDE when changing configuration
 * Open the command palette (Ctrl + Shift + P) and execute the command > Reload Window.
 */
const config = {
  bracketSameLine: true,
  jsxSingleQuote: true,
  semi: false,
  singleQuote: true,
  trailingComma: 'none',
  printWidth: 100,
  singleAttributePerLine: true,
  tabWidth: 2,
  endOfLine: 'lf',
  overrides: [
    {
      // Markdown prose wraps at 80 columns, as markdownlint expects (MD013).
      files: '*.md',
      options: { printWidth: 80, proseWrap: 'always' }
    }
  ]
}

export default config
