package server

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func do(t *testing.T, h http.Handler, method, path string, body any) *httptest.ResponseRecorder {
	t.Helper()
	var buf bytes.Buffer
	if body != nil { _ = json.NewEncoder(&buf).Encode(body) }
	req := httptest.NewRequest(method, path, &buf)
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec
}

func TestCustomerBillFlow(t *testing.T) {
	srv := New(Config{DevMode: true})
	h := srv.Routes()

	// create customer
	rec := do(t, h, "POST", "/v1/customers", map[string]any{"id":"c1","vendorId":"v1","name":"Asha","defaultQty":1.0,"startDate":"2026-12-01","rounding":"nearest_rupee"})
	if rec.Code != 200 { t.Fatalf("create customer: %d %s", rec.Code, rec.Body.String()) }

	// rate
	rec = do(t, h, "POST", "/v1/rates", map[string]any{"id":"r1","customerId":"c1","rate":60,"effectiveFrom":"2026-12-01"})
	if rec.Code != 200 { t.Fatalf("rate: %d", rec.Code) }

	// delivery
	rec = do(t, h, "POST", "/v1/deliveries", map[string]any{"id":"d1","customerId":"c1","deliveryDate":"2026-12-01","status":"delivered","qty":1})
	if rec.Code != 200 { t.Fatalf("delivery: %d %s", rec.Code, rec.Body.String()) }

	// generate bill (today after month so past unrecorded days auto-resolve per rules)
	rec = do(t, h, "POST", "/v1/bills/generate", map[string]any{"customerId":"c1","month":"2026-12","today":"2027-01-05","vendorRounding":"none"})
	if rec.Code != 200 { t.Fatalf("generate: %d %s", rec.Code, rec.Body.String()) }
	var bill map[string]any
	_ = json.Unmarshal(rec.Body.Bytes(), &bill)
	if bill["status"] != "draft" { t.Fatalf("status=%v", bill["status"]) }
	if bill["totalQty"].(float64) != 31 { t.Fatalf("qty=%v", bill["totalQty"]) } // 1L/day all month
	if bill["amountDue"].(float64) != 1860 { t.Fatalf("amount=%v", bill["amountDue"]) }

	id := bill["id"].(string)
	rec = do(t, h, "POST", "/v1/bills/"+id+"/finalise", map[string]any{"today":"2027-01-05"})
	if rec.Code != 200 { t.Fatalf("finalise: %d %s", rec.Code, rec.Body.String()) }
	_ = json.Unmarshal(rec.Body.Bytes(), &bill)
	if bill["status"] != "finalised" { t.Fatalf("finalised status=%v", bill["status"]) }

	// sync pull
	rec = do(t, h, "GET", "/v1/sync/pull?cursor=0", nil)
	if rec.Code != 200 { t.Fatalf("pull: %d", rec.Code) }
	var pull map[string]any
	_ = json.Unmarshal(rec.Body.Bytes(), &pull)
	if pull["changes"].([]any) == nil { t.Fatalf("changes missing") }
}
