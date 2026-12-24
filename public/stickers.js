// One drawing for each category. They are SVG: shapes written as code.
const drawings = {
  Food: '<path d="M8 54H152Q152 138 80 138Q8 138 8 54Z" fill="#ff7a3d"/><ellipse cx="80" cy="54" rx="72" ry="20" fill="#ffe9b8"/><path d="M34 54q12-18 26 0t26 0t24 0" fill="none" stroke="#e09a1c" stroke-width="7"/><circle cx="102" cy="46" r="13" fill="#fff"/><circle cx="102" cy="46" r="5" fill="#ffc52e" stroke="none"/><path d="M116 50L148 4M128 54L164 14" fill="none" stroke-width="6"/><path d="M62 92v6M100 92v6M72 106q9 9 18 0" fill="none"/>',
  Travel: '<path d="M10 106V62Q10 24 48 24H106Q130 24 142 58L154 80V106Z" fill="#ffd23f"/><path d="M10 78H154V106H10Z" fill="#23b573"/><path d="M30 66V50q0-8 10-8h28v24zM82 42h26q12 0 18 24H82z" fill="#d6f3ff"/><circle cx="44" cy="112" r="17" fill="#2a2550"/><circle cx="126" cy="112" r="17" fill="#2a2550"/>',
  Shopping: '<path d="M26 50H134L146 142H14Z" fill="#ff7fae"/><path d="M54 68V40Q80 0 106 40V68" fill="none"/><path d="M60 94v6M100 94v6M70 110q10 10 20 0" fill="none"/>',
  Bills: '<path d="M44 6H116Q124 6 124 14V136Q124 144 116 144H44Q36 144 36 136V14Q36 6 44 6Z" fill="#6cc8ff"/><path d="M48 24H112V112H48Z" fill="#fff"/><path d="M72 128h16M66 54v6M94 54v6M70 72q10 10 20 0" fill="none"/>',
  Study: '<path d="M80 34Q48 14 12 26V122Q48 110 80 130Q112 110 148 122V26Q112 14 80 34Z" fill="#fff"/><path d="M80 34V130" fill="none"/><path d="M26 50q20-4 38 6M26 72q20-4 38 6M96 56q18-10 38-6M96 78q18-10 38-6" fill="none" stroke="#ffb627"/>',
  Health: '<path d="M20 44H140V134H20Z" fill="#fff"/><path d="M56 44V24H104V44" fill="none"/><path d="M68 62H92V78H108V102H92V118H68V102H52V78H68Z" fill="#f2655a"/>',
  Fun: '<path d="M12 60H148V136H12Z" fill="#a98bff"/><path d="M12 60L142 22L148 46L16 84Z" fill="#fff"/><path d="M44 52l20 16M84 40l20 16" fill="none"/><path d="M64 96v6M98 96v6M72 112q9 9 18 0" fill="none"/>',
  Other: '<path d="M18 62H142V138H18Z" fill="#7fe0d2"/><path d="M8 40H152V66H8Z" fill="#7fe0d2"/><path d="M68 40H92V138H68Z" fill="#ffd23f"/><path d="M80 40Q40 0 34 26Q34 40 80 40Q126 40 126 26Q120 0 80 40Z" fill="#ffd23f"/>'
};

// Words that help the app pick a category by itself
const hints = {
  Food: ["chai", "tea", "coffee", "lunch", "dinner", "breakfast", "snack", "canteen", "momo", "maggi", "pizza", "burger", "samosa", "biscuit", "juice", "food", "cake", "chips", "dosa", "milk", "fruit"],
  Travel: ["auto", "bus", "cab", "uber", "ola", "rapido", "train", "metro", "petrol", "fuel", "parking", "toll"],
  Shopping: ["cloth", "shirt", "jeans", "shoe", "kurti", "dress", "perfume", "bag", "makeup", "amazon", "flipkart", "myntra", "watch"],
  Bills: ["recharge", "bill", "rent", "wifi", "electricity"],
  Study: ["book", "notebook", "pen", "photocopy", "print", "xerox", "notes", "course", "exam", "fee", "stationery"],
  Health: ["medicine", "doctor", "pharmacy", "chemist", "gym", "tablet"],
  Fun: ["movie", "game", "netflix", "spotify", "concert", "party", "outing"]
};

function guessCategory(text) {
  const words = text.toLowerCase().split(/[^a-z]+/);
  for (const category in hints) {
    // "momos" starts with "momo", so it counts as Food
    if (words.some((word) => hints[category].some((hint) => word.startsWith(hint)))) return category;
  }
  return "Other";
}
