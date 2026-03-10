/**
 * Text Chunker - JavaScript implementation
 * Splits text into chunks with configurable size and overlap
 */

class TextChunker {
    constructor(chunkSize = 500, overlap = 50, delimiter = '\n\n') {
        this.chunkSize = chunkSize;
        this.overlap = overlap;
        this.delimiter = delimiter;
        this.separators = ['\n\n', '。', '. ', ' ', ''];
    }

    /**
     * Preprocess text based on selected rules
     */
    preprocessText(text, replaceSpaces = true, deleteUrls = false) {
        let processed = text;

        if (deleteUrls) {
            // Remove URLs
            processed = processed.replace(/https?:\/\/[^\s]+/g, '');
            // Remove email addresses
            processed = processed.replace(/[\w.-]+@[\w.-]+\.\w+/g, '');
        }

        if (replaceSpaces) {
            // Replace consecutive spaces, newlines, and tabs
            processed = processed.replace(/[ \t]+/g, ' ');
            processed = processed.replace(/\n{3,}/g, '\n\n');
        }

        return processed.trim();
    }

    /**
     * Main chunking method: delimiter first, then character count, overlap only when needed
     */
    chunkText(text) {
        if (!text || text.trim().length === 0) {
            return [];
        }

        const chunks = [];
        const delimiter = this.delimiter || '\n\n';
        
        // Step 1: Split by delimiter - each delimiter creates a separate section
        const delimiterParts = text.split(delimiter);
        
        let currentPosition = 0;
        
        for (let i = 0; i < delimiterParts.length; i++) {
            const part = delimiterParts[i].trim();
            
            // Skip empty parts
            if (!part) {
                continue;
            }
            
            // Check if the part itself exceeds chunk size
            if (part.length > this.chunkSize) {
                // Part is too large, split it with overlap
                const subChunks = this.splitLargePartWithOverlap(part, currentPosition);
                chunks.push(...subChunks);
                currentPosition += part.length;
            } else {
                // Create a chunk for this delimiter-separated part
                chunks.push({
                    text: part,
                    start: currentPosition,
                    end: currentPosition + part.length,
                    length: part.length
                });
                currentPosition += part.length;
            }
        }
        
        return chunks;
    }
    
    /**
     * Split a large part that exceeds chunk size using overlap
     */
    splitLargePartWithOverlap(text, startPosition) {
        const chunks = [];
        let start = 0;
        let position = startPosition;
        
        while (start < text.length) {
            const end = Math.min(start + this.chunkSize, text.length);
            const chunk = text.substring(start, end);
            
            chunks.push({
                text: chunk,
                start: position + start,
                end: position + end,
                length: chunk.length
            });
            
            // Move start position considering overlap
            start += this.chunkSize - this.overlap;
            
            // Prevent infinite loop
            if (start >= text.length) break;
        }
        
        return chunks;
    }

    /**
     * Preview chunks (limit to first N chunks)
     */
    previewChunks(text, limit = 5) {
        const allChunks = this.chunkText(text);
        return {
            chunks: allChunks.slice(0, limit),
            totalChunks: allChunks.length,
            previewLimit: limit
        };
    }
}

// UI Controller
class ChunkerUI {
    constructor() {
        this.chunker = new TextChunker();
        this.initializeElements();
        this.attachEventListeners();
    }

    initializeElements() {
        this.delimiterInput = document.getElementById('delimiter');
        this.chunkSizeInput = document.getElementById('chunkSize');
        this.chunkOverlapInput = document.getElementById('chunkOverlap');
        this.replaceSpacesCheckbox = document.getElementById('replaceSpaces');
        this.deleteUrlsCheckbox = document.getElementById('deleteUrls');
        this.inputTextArea = document.getElementById('inputText');
        this.previewBtn = document.getElementById('previewBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.previewContent = document.getElementById('previewContent');
        this.estimatedChunks = document.getElementById('estimatedChunks');
        this.fileInput = document.getElementById('fileInput');
        this.uploadBtn = document.getElementById('uploadBtn');
        this.fileName = document.getElementById('fileName');
    }

    attachEventListeners() {
        this.previewBtn.addEventListener('click', () => this.generatePreview());
        this.resetBtn.addEventListener('click', () => this.reset());
        
        // Auto-update on input changes
        this.chunkSizeInput.addEventListener('input', () => this.updateChunker());
        this.chunkOverlapInput.addEventListener('input', () => this.updateChunker());
        this.delimiterInput.addEventListener('input', () => this.updateChunker());
        
        // File upload
        this.uploadBtn.addEventListener('click', () => this.fileInput.click());
        this.fileInput.addEventListener('change', (e) => this.handleFileUpload(e));
    }
    
    /**
     * Handle file upload
     */
    async handleFileUpload(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        // Check file size (max 10MB)
        const maxSize = 10 * 1024 * 1024; // 10MB
        if (file.size > maxSize) {
            alert('File is too large. Maximum size is 10MB.');
            return;
        }
        
        // Display file name
        this.fileName.textContent = file.name;
        
        // Check if it's a PDF file
        if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
            await this.handlePDFUpload(file);
        } else {
            // Handle text files
            const reader = new FileReader();
            
            reader.onload = (e) => {
                const text = e.target.result;
                this.inputTextArea.value = text;
                
                // Auto-generate preview after loading
                this.generatePreview();
            };
            
            reader.onerror = () => {
                alert('Error reading file. Please try again.');
                this.fileName.textContent = '';
            };
            
            // Read file as text
            reader.readAsText(file);
        }
    }
    
    /**
     * Handle PDF file upload and extract text
     */
    async handlePDFUpload(file) {
        try {
            // Show loading message
            this.inputTextArea.value = 'Loading PDF...';
            
            // Wait for PDF.js to be available
            if (typeof window.pdfjsLib === 'undefined') {
                throw new Error('PDF.js library not loaded. Please refresh the page and try again.');
            }
            
            // Configure PDF.js worker
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
            
            // Read file as array buffer
            const arrayBuffer = await file.arrayBuffer();
            
            // Load PDF document
            const loadingTask = window.pdfjsLib.getDocument({ data: arrayBuffer });
            const pdf = await loadingTask.promise;
            
            console.log(`PDF loaded: ${pdf.numPages} pages`);
            
            let fullText = '';
            
            // Extract text from each page
            for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
                const page = await pdf.getPage(pageNum);
                const textContent = await page.getTextContent();
                
                // Combine text items with proper spacing
                const pageText = textContent.items
                    .map(item => {
                        // Handle text items
                        if (item.str) {
                            return item.str;
                        }
                        return '';
                    })
                    .filter(str => str.trim().length > 0)
                    .join(' ');
                
                if (pageText.trim()) {
                    fullText += pageText + '\n\n';
                }
                
                console.log(`Page ${pageNum} extracted: ${pageText.length} characters`);
            }
            
            if (!fullText.trim()) {
                throw new Error('No text could be extracted from the PDF. The PDF might be image-based or encrypted.');
            }
            
            // Set extracted text
            this.inputTextArea.value = fullText.trim();
            
            console.log(`Total text extracted: ${fullText.length} characters`);
            
            // Auto-generate preview
            this.generatePreview();
            
        } catch (error) {
            console.error('Error reading PDF:', error);
            alert(`Error reading PDF file: ${error.message}\n\nPlease try again or use a text file.`);
            this.fileName.textContent = '';
            this.inputTextArea.value = '';
        }
    }

    updateChunker() {
        const chunkSize = parseInt(this.chunkSizeInput.value) || 500;
        const overlap = parseInt(this.chunkOverlapInput.value) || 50;
        const delimiter = this.delimiterInput.value.replace(/\\n/g, '\n').replace(/\\t/g, '\t');

        this.chunker = new TextChunker(chunkSize, overlap, delimiter);
    }

    generatePreview() {
        this.updateChunker();

        const text = this.inputTextArea.value;
        if (!text.trim()) {
            this.showEmptyState('Please enter some text to preview');
            return;
        }

        // Preprocess text
        const processedText = this.chunker.preprocessText(
            text,
            this.replaceSpacesCheckbox.checked,
            this.deleteUrlsCheckbox.checked
        );

        // Generate chunks
        const result = this.chunker.previewChunks(processedText, 5);
        
        // Update UI
        this.estimatedChunks.textContent = result.totalChunks;
        this.renderChunks(result.chunks, result.totalChunks, result.previewLimit);
    }

    renderChunks(chunks, totalChunks, previewLimit) {
        if (chunks.length === 0) {
            this.showEmptyState('No chunks generated');
            return;
        }

        let html = '';
        
        if (totalChunks > previewLimit) {
            html += `<div class="preview-notice">Showing first ${previewLimit} of ${totalChunks} chunks</div>`;
        }

        chunks.forEach((chunk, index) => {
            html += `
                <div class="chunk-item">
                    <div class="chunk-header">
                        <span class="chunk-number">Chunk ${index + 1}</span>
                        <span class="chunk-info">${chunk.length} characters</span>
                    </div>
                    <div class="chunk-content">${this.escapeHtml(chunk.text)}</div>
                    <div class="chunk-footer">
                        <span class="chunk-range">Position: ${chunk.start} - ${chunk.end}</span>
                    </div>
                </div>
            `;
        });

        this.previewContent.innerHTML = html;
    }

    showEmptyState(message = 'Click "Preview Chunk" to see results') {
        this.previewContent.innerHTML = `
            <div class="empty-state">
                <span class="search-icon">🔍</span>
                <p>${message}</p>
            </div>
        `;
        this.estimatedChunks.textContent = '0';
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    reset() {
        this.delimiterInput.value = '\\n\\n';
        this.chunkSizeInput.value = '1024';
        this.chunkOverlapInput.value = '50';
        this.replaceSpacesCheckbox.checked = true;
        this.deleteUrlsCheckbox.checked = false;
        this.showEmptyState();
        this.updateChunker();
    }
}

// Initialize the application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new ChunkerUI();
});

// Export for use in other modules if needed
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { TextChunker, ChunkerUI };
}
