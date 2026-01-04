#!/bin/bash
# Test full flow

BASE_URL="http://localhost:3000/api"

echo "Logging in as Waiter..."
WAITER_TOKEN=$(curl -s -X POST $BASE_URL/login -H "Content-Type: application/json" -d '{"username":"waiter","password":"123456"}' | jq -r .token)
echo "Waiter Token: $WAITER_TOKEN"

echo "Logging in as Kitchen..."
KITCHEN_TOKEN=$(curl -s -X POST $BASE_URL/login -H "Content-Type: application/json" -d '{"username":"kitchen","password":"123456"}' | jq -r .token)

echo "Logging in as Cashier..."
CASHIER_TOKEN=$(curl -s -X POST $BASE_URL/login -H "Content-Type: application/json" -d '{"username":"cashier","password":"123456"}' | jq -r .token)

echo "---"

echo "1. Waiter opening a table (Table 5)..."
ORDER_RES=$(curl -s -X POST $BASE_URL/orders -H "Content-Type: application/json" -H "Authorization: Bearer $WAITER_TOKEN" -d '{"table_no":"5"}')
echo $ORDER_RES
ORDER_ID=$(echo $ORDER_RES | jq -r .id)
echo "Order ID: $ORDER_ID"

if [ "$ORDER_ID" == "null" ]; then
    echo "Failed to create order"
    exit 1
fi

echo "---"

echo "2. Add product to order (need a product first)..."
# Admin seeds a product usually, but Waiter can add product? "Ürün ekleme: Admin, Garson...".
# Let's add a product as Waiter (since they have permission).
PROD_RES=$(curl -s -X POST $BASE_URL/products -H "Content-Type: multipart/form-data" -H "Authorization: Bearer $WAITER_TOKEN" -F "name=Cay" -F "price=15")
echo "Added Product: $PROD_RES"
PROD_ID=$(echo $PROD_RES | jq -r .id)
echo "Product ID: $PROD_ID"

echo "Adding Product to Order..."
ADD_RES=$(curl -s -X POST $BASE_URL/orders/$ORDER_ID/items -H "Content-Type: application/json" -H "Authorization: Bearer $WAITER_TOKEN" -d "{\"productId\":$PROD_ID, \"quantity\":2}")
echo "Add result: $ADD_RES"

echo "---"

echo "3. Kitchen checking orders..."
KITCHEN_RES=$(curl -s -H "Authorization: Bearer $KITCHEN_TOKEN" "$BASE_URL/orders?status=OPEN")
echo "Kitchen view: $KITCHEN_RES"

# Check if order 5 is in kitchen list
if echo "$KITCHEN_RES" | grep -q "Table 5" || echo "$KITCHEN_RES" | grep -q "\"table_no\":\"5\""; then
    echo "SUCCESS: Kitchen sees Table 5"
else
    echo "FAIL: Kitchen cannot see Table 5"
fi

echo "---"

echo "4. Cashier closing order..."
CLOSE_RES=$(curl -s -X POST "$BASE_URL/orders/$ORDER_ID/close" -H "Authorization: Bearer $CASHIER_TOKEN")
echo "Close Result: $CLOSE_RES"

echo "---"
echo "5. Verify Z-Report..."
Z_RES=$(curl -s -H "Authorization: Bearer $CASHIER_TOKEN" "$BASE_URL/reports/z-report")
echo "Z-Report: $Z_RES"
