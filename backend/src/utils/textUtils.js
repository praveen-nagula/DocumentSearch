/**
 * Sanitizes text from LLM responses to fix common formatting issues
 * @param {string} text - The text to sanitize
 * @returns {string} The sanitized text
 */
function sanitizeText(text) {
    if (!text) return '';
    
    return text
        // Remove all markdown formatting (bold, italic, etc)
        .replace(/\*\*([^*]+)\*\*/g, '$1') // Bold
        .replace(/\*([^*]+)\*/g, '$1') // Italic
        .replace(/\_\_([^_]+)\_\_/g, '$1') // Underline
        .replace(/\_([^_]+)\_/g, '$1') // Alternate italic
        .replace(/\`([^`]+)\`/g, '$1') // Code
        
        // Fix spacing between words and special characters
        .replace(/\s+/g, ' ') // Replace multiple spaces with a single space
        .replace(/\s+([.,;:!?)])/g, '$1') // Remove spaces before punctuation
        .replace(/([({])\s+/g, '$1') // Remove spaces after opening brackets
        
        // Fix specific spacing issues with special terms and characters
        .replace(/(\w)\s+\-\s+(\w)/g, '$1-$2') // Fix "e - mail" to "e-mail"
        .replace(/TR\s+N/gi, 'TRN') // Fix "TR N" to "TRN"
        .replace(/S\s+M\s+S/gi, 'SMS') // Fix "S M S" to "SMS"
        
        // Normalize quotes and other special characters
        .replace(/[""]/g, '"')
        .replace(/['']/g, "'")
        
        // Remove unnecessary non-breaking spaces and zero-width spaces
        .replace(/\u00A0/g, ' ')
        .replace(/\u200B/g, '')
        
        .trim();
}

module.exports = {
    sanitizeText
};
