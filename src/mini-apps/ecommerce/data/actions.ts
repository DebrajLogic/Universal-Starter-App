// Compatibility exports while screens move into feature-owned views.
export { createProduct, updateProduct, deleteProduct, updateProductStock, createProductCategory, createEcommercePrompt, updateEcommercePrompt, deleteEcommercePrompt } from "../features/products/products.actions";
export { saveCart, reduceProductStock } from "../features/cart/cart.actions";
export { createOrder, updateOrder, deleteOrder } from "../features/orders/orders.actions";
export { createReview, updateReview, deleteReview } from "../features/reviews/reviews.actions";
