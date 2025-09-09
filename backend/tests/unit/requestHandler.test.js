const { makeRequest } = require('../../src/utils/requestHandler');
const axios = require('axios');

// Mock dependencies
jest.mock('axios');

describe('Request Handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  
  describe('makeRequest', () => {
    test('should call axios with the provided options', async () => {
      const mockResponse = { data: { result: 'success' } };
      axios.mockResolvedValueOnce(mockResponse);
      
      const options = {
        method: 'GET',
        url: 'https://api.example.com/data',
        headers: { 'Content-Type': 'application/json' }
      };
      
      const result = await makeRequest(options);
      
      expect(axios).toHaveBeenCalledWith(options);
      expect(result).toEqual(mockResponse.data);
    });
    
    test('should throw error when axios request fails', async () => {
      const mockError = new Error('Network error');
      axios.mockRejectedValueOnce(mockError);
      
      const options = {
        method: 'GET',
        url: 'https://api.example.com/data'
      };
      
      await expect(makeRequest(options)).rejects.toThrow('Network error');
    });
    
    test('should forward the complete error object', async () => {
      const mockError = {
        response: {
          status: 403,
          data: { error: 'Forbidden' }
        },
        message: 'Request failed with status code 403'
      };
      
      axios.mockRejectedValueOnce(mockError);
      
      const options = {
        method: 'POST',
        url: 'https://api.example.com/data',
        data: { test: 'payload' }
      };
      
      try {
        await makeRequest(options);
        fail('Expected an error to be thrown');
      } catch (error) {
        expect(error).toEqual(mockError);
      }
    });
    
    test('should handle different HTTP methods', async () => {
      axios.mockResolvedValueOnce({ data: { result: 'GET success' } });
      await makeRequest({ method: 'GET', url: 'https://api.example.com/data' });
      expect(axios).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET' }));
      
      axios.mockResolvedValueOnce({ data: { result: 'POST success' } });
      await makeRequest({ method: 'POST', url: 'https://api.example.com/data' });
      expect(axios).toHaveBeenCalledWith(expect.objectContaining({ method: 'POST' }));
      
      axios.mockResolvedValueOnce({ data: { result: 'PUT success' } });
      await makeRequest({ method: 'PUT', url: 'https://api.example.com/data' });
      expect(axios).toHaveBeenCalledWith(expect.objectContaining({ method: 'PUT' }));
      
      axios.mockResolvedValueOnce({ data: { result: 'DELETE success' } });
      await makeRequest({ method: 'DELETE', url: 'https://api.example.com/data' });
      expect(axios).toHaveBeenCalledWith(expect.objectContaining({ method: 'DELETE' }));
    });
  });
});
