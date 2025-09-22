const mongoose = require("mongoose");

const faqSchema = new mongoose.Schema(
  {
    faqId: { type: String, required: true },
    answer: { type: String, required: true },
    category: { type: String },
    question: { type: String, required: true },
    questionType: { type: String },
    subCategory: { type: String },
  },
  { collection: "faq" }
);

module.exports = mongoose.model("FaqDocument", faqSchema);
