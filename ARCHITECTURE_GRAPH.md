This file is a merged representation of a subset of the codebase, containing specifically included files, combined into a single document by Repomix.

# File Summary

## Purpose
This file contains a packed representation of a subset of the repository's contents that is considered the most important context.
It is designed to be easily consumable by AI systems for analysis, code review,
or other automated processes.

## File Format
The content is organized as follows:
1. This summary section
2. Repository information
3. Directory structure
4. Repository files (if enabled)
5. Multiple file entries, each consisting of:
  a. A header with the file path (## File: path/to/file)
  b. The full contents of the file in a code block

## Usage Guidelines
- This file should be treated as read-only. Any changes should be made to the
  original repository files, not this packed version.
- When processing this file, use the file path to distinguish
  between different files in the repository.
- Be aware that this file may contain sensitive information. Handle it with
  the same level of security as you would the original repository.

## Notes
- Some files may have been excluded based on .gitignore rules and Repomix's configuration
- Binary files are not included in this packed representation. Please refer to the Repository Structure section for a complete list of file paths, including binary files
- Only files matching these patterns are included: client/src/**, server/**
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
```
client/
  src/
    components/
      AppLayout.jsx
      ToastContext.jsx
    pages/
      HomePage.jsx
      LoginPage.jsx
      RegisterPage.jsx
      WalletPage.jsx
    services/
      api.js
      authService.js
      healthService.js
      socket.js
      walletService.js
    App.jsx
    index.css
    main.jsx
server/
  middleware/
    authMiddleware.js
    errorMiddleware.js
  prisma/
    schema.prisma
  routes/
    authRoutes.js
    coinRoutes.js
    healthRoutes.js
    transactionRoutes.js
  services/
    authService.js
    coinService.js
    healthService.js
    ledgerService.js
  index.js
  package.json
```


## Dependency Graph (madge)

```
Processed 16 files (660ms) 

client/src/services/api.js
client/src/services/authService.js
  client/src/services/api.js
client/src/services/healthService.js
  client/src/services/api.js
client/src/services/socket.js
client/src/services/walletService.js
  client/src/services/api.js
server/index.js
  server/middleware/errorMiddleware.js
  server/routes/authRoutes.js
  server/routes/coinRoutes.js
  server/routes/healthRoutes.js
  server/routes/transactionRoutes.js
  server/services/authService.js
server/middleware/authMiddleware.js
server/middleware/errorMiddleware.js
server/routes/authRoutes.js
  server/services/authService.js
server/routes/coinRoutes.js
  server/middleware/authMiddleware.js
  server/services/ledgerService.js
server/routes/healthRoutes.js
  server/services/healthService.js
server/routes/transactionRoutes.js
  server/middleware/authMiddleware.js
  server/services/coinService.js
server/services/authService.js
  server/services/coinService.js
server/services/coinService.js
  server/services/ledgerService.js
server/services/healthService.js
server/services/ledgerService.js

```
