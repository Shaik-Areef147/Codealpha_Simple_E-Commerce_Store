const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../server");

test("health endpoint returns ok", async () => {
  const response = await request(app).get("/api/health").expect(200);
  assert.equal(response.body.ok, true);
});

test("products endpoint returns seeded products", async () => {
  const response = await request(app).get("/api/products").expect(200);
  assert.ok(response.body.length >= 6);
  assert.ok(response.body[0].name);
});

test("registered user can place an order", async () => {
  const agent = request.agent(app);
  const email = `buyer-${Date.now()}@example.com`;

  const registerResponse = await agent
    .post("/api/auth/register")
    .send({ name: "Test Buyer", email, password: "secret123" })
    .expect(201);

  assert.equal(registerResponse.body.user.email, email);

  const productsResponse = await agent.get("/api/products").expect(200);
  const product = productsResponse.body.find((item) => item.stock > 0);
  assert.ok(product);

  const orderResponse = await agent
    .post("/api/orders")
    .send({
      customerName: "Test Buyer",
      phone: "1234567890",
      address: "123 Test Street, Example City",
      items: [{ productId: product.id, quantity: 1 }]
    })
    .expect(201);

  assert.ok(orderResponse.body.orderId);

  const ordersResponse = await agent.get("/api/orders").expect(200);
  assert.equal(ordersResponse.body[0].id, orderResponse.body.orderId);
  assert.equal(ordersResponse.body[0].items.length, 1);
});
