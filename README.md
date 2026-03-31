# translate-json

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg) ![License](https://img.shields.io/badge/license-MIT-green.svg) ![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-3178C6.svg)

> Translate i18n JSON files to multiple languages. Keeps structure, translates values.

## Features

- CLI tool
- TypeScript support

## Tech Stack

**Runtime:**
- TypeScript v6.0.2

## Prerequisites

- Node.js >= 18.0.0
- npm or yarn

## Installation

```bash
cd translate-json
npm install
```

Or install globally:

```bash
npm install -g translate-json
```

## Usage

### CLI

```bash
translate-json
```

### Available Scripts

| Script | Command |
|--------|---------|
| `npm run build` | `tsc` |
| `npm run start` | `node dist/index.js` |

## Project Structure

```
├── src
│   ├── formatter.ts
│   ├── index.ts
│   ├── interpolation.ts
│   ├── parser.ts
│   └── translator.ts
├── package.json
└── tsconfig.json
```

## License

This project is licensed under the **MIT** license.

## Author

**Zakaria Kone**
