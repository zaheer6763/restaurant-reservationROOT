/**
 * Reusable Mongoose schema plugin applied to every model.
 * Normalizes the JSON output of documents:
 *  - removes __v
 *  - renames _id -> id
 *  - strips any field marked `private: true` in its schema definition
 *
 * Usage inside a model file:
 *   const toJSON = require('./plugins/toJSON.plugin');
 *   schema.plugin(toJSON);
 */
const toJSON = (schema) => {
  schema.options.toJSON = {
    virtuals: true,
    versionKey: false,
    transform(doc, ret) {
      Object.keys(schema.paths).forEach((path) => {
        if (schema.paths[path].options && schema.paths[path].options.private) {
          delete ret[path];
        }
      });
      ret.id = ret._id?.toString();
      delete ret._id;
      return ret;
    },
  };
};

module.exports = toJSON;
