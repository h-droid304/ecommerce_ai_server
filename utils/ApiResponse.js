/**
 * Standardized API Response Helper
 * Ensures consistent response format across all endpoints
 */
class ApiResponse {
  /**
   * @param {number} statusCode - HTTP status code
   * @param {Object} data - Response data payload
   * @param {string} message - Response message
   */
  constructor(statusCode, data, message = 'Success') {
    this.statusCode = statusCode;
    this.data = data;
    this.message = message;
    this.success = statusCode < 400;
  }

  /**
   * Send response through Express res object
   * @param {Object} res - Express response object
   */
  send(res) {
    return res.status(this.statusCode).json({
      success: this.success,
      message: this.message,
      data: this.data,
    });
  }
}

export default ApiResponse;
