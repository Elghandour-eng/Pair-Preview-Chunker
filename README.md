# Text Chunker Preview

A JavaScript-based text chunking tool with live HTML preview, inspired by document processing systems like Dify.

## Features

- **Configurable Chunk Settings**
  - Adjustable maximum chunk length (50-5000 characters)
  - Customizable chunk overlap for context preservation
  - Custom delimiter support (e.g., `\n\n`, `\n`, custom strings)

- **File Upload Support**
  - Upload text files (.txt, .md, .json, .csv, .log)
  - Upload and extract text from PDF files (.pdf)
  - Maximum file size: 10MB
  - Auto-preview after upload

- **Text Pre-processing**
  - Replace consecutive spaces, newlines, and tabs
  - Remove URLs and email addresses

- **Smart Chunking Algorithm**
  - Delimiter-first splitting (respects natural text boundaries)
  - Character count enforcement
  - Overlap only applied when individual parts exceed chunk size

- **Live Preview**
  - Real-time chunk preview (first 5 chunks)
  - Total chunk count estimation
  - Character count and position information for each chunk
  - Dark-themed, modern UI

## Usage

1. Open `index.html` in your web browser
2. Configure your chunking settings:
   - Set the delimiter (default: `\n\n`)
   - Adjust maximum chunk length (default: 1024 characters)
   - Set chunk overlap (default: 50 characters)
3. Enable/disable pre-processing rules as needed
4. **Upload a file** or paste/type your text in the input area
5. Click "Preview Chunk" to see the results

## Files

- **index.html** - Main HTML structure and UI layout
- **chunker.js** - Core chunking logic and UI controller
- **styles.css** - Dark-themed styling

## Implementation Details

### TextChunker Class

The `TextChunker` class implements the core chunking algorithm:

```javascript
const chunker = new TextChunker(chunkSize, overlap, delimiter);
const result = chunker.previewChunks(text, limit);
```

**Methods:**
- `preprocessText(text, replaceSpaces, deleteUrls)` - Clean and normalize text
- `recursiveSplit(text, separators, chunkSize)` - Split text using hierarchical separators
- `createChunksWithOverlap(text)` - Create overlapping chunks
- `chunkText(text, useRecursive)` - Main chunking method
- `previewChunks(text, limit)` - Generate preview with limited chunks

### ChunkerUI Class

Handles all UI interactions and updates:
- Real-time settings updates
- Preview generation
- Chunk rendering
- Reset functionality

## Algorithm

The chunker uses a recursive splitting approach similar to LangChain's `RecursiveCharacterTextSplitter`:

1. **Pre-processing**: Clean text based on selected rules
2. **Recursive Splitting**: Split text using separator hierarchy
3. **Overlap Application**: Add overlap between chunks for context
4. **Preview Generation**: Display first N chunks with metadata

## Browser Compatibility

Works in all modern browsers that support:
- ES6 Classes
- Template literals
- Arrow functions
- DOM manipulation APIs

## License

MIT
