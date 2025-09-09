const { sanitizeText } = require('../../src/utils/textUtils');

describe('Text Utilities', () => {
  describe('sanitizeText', () => {
    test('should handle empty input', () => {
      expect(sanitizeText('')).toBe('');
      expect(sanitizeText(null)).toBe('');
      expect(sanitizeText(undefined)).toBe('');
    });

    test('should remove markdown bold formatting', () => {
      expect(sanitizeText('This is **bold** text')).toBe('This is bold text');
      expect(sanitizeText('Multiple **bold** and **more bold** text')).toBe('Multiple bold and more bold text');
    });

    test('should remove markdown italic formatting', () => {
      expect(sanitizeText('This is *italic* text')).toBe('This is italic text');
    });

    test('should remove underline formatting', () => {
      expect(sanitizeText('This is __underlined__ text')).toBe('This is underlined text');
      expect(sanitizeText('This is _italic_ text')).toBe('This is italic text');
    });

    test('should normalize spaces', () => {
      expect(sanitizeText('Too  many    spaces')).toBe('Too many spaces');
    });

    test('should fix spacing around punctuation', () => {
      expect(sanitizeText('Hello , world !')).toBe('Hello, world!');
      expect(sanitizeText('Question ? Answer .')).toBe('Question? Answer.');
    });

    test('should fix special term spacing', () => {
      expect(sanitizeText('TR N')).toBe('TRN');
      expect(sanitizeText('e - mail')).toBe('e-mail');
      expect(sanitizeText('S M S')).toBe('SMS');
    });

    test('should handle complex cases with multiple issues', () => {
      const input = 'Your **Temporary Reference Number ( TR N )** is sent via **S M S** and **e - mail** .';
      const expected = 'Your Temporary Reference Number (TRN) is sent via SMS and e-mail.';
      expect(sanitizeText(input)).toBe(expected);
    });
  });
});
