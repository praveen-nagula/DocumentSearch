const axios = require('axios');

module.exports.makeRequest = async (options) => {
    try {
    const response = await axios(options);
    return response.data;
  } catch (error) {
    console.error('Error making request:', error.message);
    throw error;
  }
};