package server

import (
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"time"

	"smartmilk/api/internal/domain"
	"smartmilk/api/internal/store"
)

type Config struct {
	DatabaseURL string
	DevMode     bool
}

type Server struct {
	cfg     Config
	started time.Time
	store   store.Store
}

func New(cfg Config) *Server {
	return &Server{cfg: cfg, started: time.Now().UTC(), store: store.NewMemory()}
}

// NewWithStore allows tests to inject a store.
func NewWithStore(cfg Config, st store.Store) *Server {
	return &Server{cfg: cfg, started: time.Now().UTC(), store: st}
}

func (s *Server) Routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", s.handleHealth)
	mux.HandleFunc("GET /v1/export/schema", s.handleSchema)

	mux.HandleFunc("GET /v1/customers", s.handleListCustomers)
	mux.HandleFunc("POST /v1/customers", s.handleUpsertCustomer)
	mux.HandleFunc("GET /v1/customers/{id}", s.handleGetCustomer)
	mux.HandleFunc("PUT /v1/customers/{id}", s.handleUpsertCustomer)

	mux.HandleFunc("POST /v1/rates", s.handleAddRate)
	mux.HandleFunc("GET /v1/rates", s.handleListRates)

	mux.HandleFunc("POST /v1/deliveries", s.handleUpsertDelivery)
	mux.HandleFunc("GET /v1/deliveries", s.handleListDeliveries)

	mux.HandleFunc("POST /v1/pauses", s.handleAddPause)
	mux.HandleFunc("GET /v1/pauses", s.handleListPauses)

	mux.HandleFunc("POST /v1/payments", s.handleAddPayment)
	mux.HandleFunc("GET /v1/payments", s.handleListPayments)

	mux.HandleFunc("POST /v1/bills/generate", s.handleGenerateBill)
	mux.HandleFunc("POST /v1/bills/{id}/finalise", s.handleFinaliseBill)
	mux.HandleFunc("GET /v1/bills", s.handleListBills)
	mux.HandleFunc("GET /v1/bills/{id}", s.handleGetBill)

	mux.HandleFunc("POST /v1/sync/push", s.handleSyncPush)
	mux.HandleFunc("GET /v1/sync/pull", s.handleSyncPull)
	mux.HandleFunc("POST /v1/import", s.handleImport)

	return withJSON(mux)
}

func (s *Server) handleHealth(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{"ok": true, "service": "smartmilk-api", "started": s.started.Format(time.RFC3339), "db": s.cfg.DatabaseURL != ""})
}
func (s *Server) handleSchema(w http.ResponseWriter, r *http.Request) { writeJSON(w, http.StatusOK, map[string]any{"version": 1, "name": "SmartMilkExportV1"}) }

func (s *Server) handleListCustomers(w http.ResponseWriter, r *http.Request) { writeJSON(w, 200, map[string]any{"items": s.store.ListCustomers()}) }
func (s *Server) handleGetCustomer(w http.ResponseWriter, r *http.Request) {
	c, err := s.store.GetCustomer(r.PathValue("id"))
	if errors.Is(err, store.ErrNotFound) { writeJSON(w, 404, map[string]any{"error":"not_found"}); return }
	writeJSON(w, 200, c)
}
func (s *Server) handleUpsertCustomer(w http.ResponseWriter, r *http.Request) {
	var c domain.Customer
	if err := json.NewDecoder(r.Body).Decode(&c); err != nil { writeJSON(w, 400, map[string]any{"error":"bad_json"}); return }
	if c.ID == "" { c.ID = r.PathValue("id") }
	if c.ID == "" { c.ID = "cust-" + strconv.FormatInt(time.Now().UnixNano(), 10) }
	if c.Name == "" { writeJSON(w, 400, map[string]any{"error":"name_required"}); return }
	c = s.store.UpsertCustomer(c)
	writeJSON(w, 200, c)
}

func (s *Server) handleAddRate(w http.ResponseWriter, r *http.Request) {
	var rc domain.RateCard
	if err := json.NewDecoder(r.Body).Decode(&rc); err != nil { writeJSON(w, 400, map[string]any{"error":"bad_json"}); return }
	if rc.ID == "" { rc.ID = "rate-" + strconv.FormatInt(time.Now().UnixNano(), 10) }
	writeJSON(w, 200, s.store.AddRateCard(rc))
}
func (s *Server) handleListRates(w http.ResponseWriter, r *http.Request) { writeJSON(w, 200, map[string]any{"items": s.store.ListRateCards()}) }

func (s *Server) handleUpsertDelivery(w http.ResponseWriter, r *http.Request) {
	var e domain.DeliveryEntry
	if err := json.NewDecoder(r.Body).Decode(&e); err != nil { writeJSON(w, 400, map[string]any{"error":"bad_json"}); return }
	if e.ID == "" { e.ID = "del-" + strconv.FormatInt(time.Now().UnixNano(), 10) }
	saved, err := s.store.UpsertDelivery(e)
	if errors.Is(err, store.ErrBillFinalised) { writeJSON(w, 409, map[string]any{"error":"bill_finalised","message":"Bill is finalised; create an adjustment."}); return }
	writeJSON(w, 200, saved)
}
func (s *Server) handleListDeliveries(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	writeJSON(w, 200, map[string]any{"items": s.store.ListDeliveries(q.Get("customerId"), q.Get("from"), q.Get("to"))})
}

func (s *Server) handleAddPause(w http.ResponseWriter, r *http.Request) {
	var p domain.Pause
	if err := json.NewDecoder(r.Body).Decode(&p); err != nil { writeJSON(w, 400, map[string]any{"error":"bad_json"}); return }
	if p.ID == "" { p.ID = "pause-" + strconv.FormatInt(time.Now().UnixNano(), 10) }
	writeJSON(w, 200, s.store.AddPause(p))
}
func (s *Server) handleListPauses(w http.ResponseWriter, r *http.Request) { writeJSON(w, 200, map[string]any{"items": s.store.ListPauses()}) }

func (s *Server) handleAddPayment(w http.ResponseWriter, r *http.Request) {
	var p domain.Payment
	if err := json.NewDecoder(r.Body).Decode(&p); err != nil { writeJSON(w, 400, map[string]any{"error":"bad_json"}); return }
	if p.ID == "" { p.ID = "pay-" + strconv.FormatInt(time.Now().UnixNano(), 10) }
	writeJSON(w, 200, s.store.AddPayment(p))
}
func (s *Server) handleListPayments(w http.ResponseWriter, r *http.Request) { writeJSON(w, 200, map[string]any{"items": s.store.ListPayments(r.URL.Query().Get("customerId"))}) }

func (s *Server) handleGenerateBill(w http.ResponseWriter, r *http.Request) {
	var body struct { CustomerID string `json:"customerId"`; Month string `json:"month"`; Today string `json:"today"`; VendorRounding string `json:"vendorRounding"` }
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil { writeJSON(w, 400, map[string]any{"error":"bad_json"}); return }
	if body.Month == "" || body.CustomerID == "" { writeJSON(w, 400, map[string]any{"error":"customerId_and_month_required"}); return }
	if body.Today == "" { body.Today = time.Now().Format("2006-01-02") }
	if body.VendorRounding == "" { body.VendorRounding = "none" }
	bill, err := s.store.GenerateBill(body.CustomerID, body.Month, body.Today, body.VendorRounding)
	if errors.Is(err, store.ErrNotFound) { writeJSON(w, 404, map[string]any{"error":"not_found"}); return }
	writeJSON(w, 200, bill)
}
func (s *Server) handleFinaliseBill(w http.ResponseWriter, r *http.Request) {
	var body struct { Today string `json:"today"`; VendorRounding string `json:"vendorRounding"` }
	_ = json.NewDecoder(r.Body).Decode(&body)
	if body.Today == "" { body.Today = time.Now().Format("2006-01-02") }
	if body.VendorRounding == "" { body.VendorRounding = "none" }
	bill, err := s.store.FinaliseBill(r.PathValue("id"), body.Today, body.VendorRounding)
	if errors.Is(err, store.ErrNotFound) { writeJSON(w, 404, map[string]any{"error":"not_found"}); return }
	writeJSON(w, 200, bill)
}
func (s *Server) handleListBills(w http.ResponseWriter, r *http.Request) { q := r.URL.Query(); writeJSON(w, 200, map[string]any{"items": s.store.ListBills(q.Get("month"), q.Get("customerId"))}) }
func (s *Server) handleGetBill(w http.ResponseWriter, r *http.Request) {
	b, err := s.store.GetBill(r.PathValue("id")); if errors.Is(err, store.ErrNotFound) { writeJSON(w,404,map[string]any{"error":"not_found"}); return }; writeJSON(w,200,b)
}

// Sync (minimal): push accepts entity upserts and applies them; pull returns changes since cursor.
func (s *Server) handleSyncPush(w http.ResponseWriter, r *http.Request) {
	var body struct { Changes []struct { Entity string `json:"entity"`; Op string `json:"op"`; Payload json.RawMessage `json:"payload"` } `json:"changes"` }
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil { writeJSON(w,400,map[string]any{"error":"bad_json"}); return }
	applied := 0
	for _, ch := range body.Changes {
		switch ch.Entity {
		case "customer":
			var v domain.Customer; if err := json.Unmarshal(ch.Payload, &v); err==nil && v.ID != "" { s.store.UpsertCustomer(v); applied++ }
		case "rate_card":
			var v domain.RateCard; if err := json.Unmarshal(ch.Payload, &v); err==nil && v.ID != "" { s.store.AddRateCard(v); applied++ }
		case "delivery_entry":
			var v domain.DeliveryEntry; if err := json.Unmarshal(ch.Payload, &v); err==nil && v.ID != "" { if _, err := s.store.UpsertDelivery(v); err == nil { applied++ } }
		case "pause":
			var v domain.Pause; if err := json.Unmarshal(ch.Payload, &v); err==nil && v.ID != "" { s.store.AddPause(v); applied++ }
		case "payment":
			var v domain.Payment; if err := json.Unmarshal(ch.Payload, &v); err==nil && v.ID != "" { s.store.AddPayment(v); applied++ }
		case "adjustment":
			var v domain.Adjustment; if err := json.Unmarshal(ch.Payload, &v); err==nil && v.ID != "" { s.store.AddAdjustment(v); applied++ }
		case "bill":
			// Bills are server-computed in normal flow; accept upsert for import/sync bootstrap.
			var v domain.Bill; if err := json.Unmarshal(ch.Payload, &v); err==nil && v.ID != "" { s.store.UpsertBill(v); applied++ }
		}
	}
	writeJSON(w, 200, map[string]any{"ok": true, "applied": applied})
}
func (s *Server) handleSyncPull(w http.ResponseWriter, r *http.Request) {
	cursor, _ := strconv.ParseInt(r.URL.Query().Get("cursor"), 10, 64)
	changes := s.store.ChangesSince(cursor)
	next := cursor
	if len(changes) > 0 { next = changes[len(changes)-1].Cursor }
	writeJSON(w, 200, map[string]any{"cursor": next, "changes": changes})
}

func (s *Server) handleImport(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Customers  []domain.Customer     `json:"customers"`
		RateCards  []domain.RateCard     `json:"rateCards"`
		Deliveries []domain.DeliveryEntry `json:"deliveryEntries"`
		Pauses     []domain.Pause        `json:"pauses"`
		Payments   []domain.Payment      `json:"payments"`
		Adjustments []domain.Adjustment  `json:"adjustments"`
		Bills      []domain.Bill         `json:"bills"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil { writeJSON(w,400,map[string]any{"error":"bad_json"}); return }
	for _, c := range body.Customers { if c.ID != "" { s.store.UpsertCustomer(c) } }
	for _, rc := range body.RateCards { if rc.ID != "" { s.store.AddRateCard(rc) } }
	for _, d := range body.Deliveries { if d.ID != "" { _, _ = s.store.UpsertDelivery(d) } }
	for _, p := range body.Pauses { if p.ID != "" { s.store.AddPause(p) } }
	for _, p := range body.Payments { if p.ID != "" { s.store.AddPayment(p) } }
	for _, a := range body.Adjustments { if a.ID != "" { s.store.AddAdjustment(a) } }
	for _, b := range body.Bills { if b.ID != "" { s.store.UpsertBill(b) } }
	writeJSON(w, 200, map[string]any{"ok": true, "imported": map[string]int{"customers":len(body.Customers),"rateCards":len(body.RateCards),"deliveries":len(body.Deliveries),"pauses":len(body.Pauses),"payments":len(body.Payments),"adjustments":len(body.Adjustments),"bills":len(body.Bills)}})
}

func withJSON(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		w.Header().Set("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS")
		if r.Method == http.MethodOptions { w.WriteHeader(http.StatusNoContent); return }
		next.ServeHTTP(w, r)
	})
}
func writeJSON(w http.ResponseWriter, status int, v any) { w.Header().Set("Content-Type", "application/json; charset=utf-8"); w.WriteHeader(status); _ = json.NewEncoder(w).Encode(v) }
