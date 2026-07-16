/**
 * Standardized success response envelope: { success, message, data }
 * (plus `meta` when present, for paginated endpoints) — matches the
 * project's required API format exactly. The HTTP status code is
 * still tracked internally (constructor arg, used by send() to call
 * res.status()) but is deliberately NOT duplicated into the JSON body:
 * it's already communicated via the actual HTTP status line, so
 * repeating it in the payload would just be redundant.
 */
class ApiResponse {
  constructor(statusCode, data = null, message = 'Success', meta = null) {
    this.statusCode = statusCode; // internal only — used by send(), not serialized
    this.success = statusCode < 400;
    this.message = message;
    this.data = data;
    if (meta) this.meta = meta;
  }

  send(res) {
    const { statusCode, ...body } = this;
    return res.status(statusCode).json(body);
  }
}

module.exports = ApiResponse;
