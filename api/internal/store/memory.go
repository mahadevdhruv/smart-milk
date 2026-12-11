package store

import (
	"errors"
	"sort"
	"sync"
	"time"

	"smartmilk/api/internal/domain"
)

var ErrNotFound = errors.New("not_found")
var ErrBillFinalised = errors.New("bill_finalised")

type Memory struct {
	mu          sync.Mutex
	Customers   map[string]domain.Customer
	RateCards   []domain.RateCard
	Pauses      []domain.Pause
	Deliveries  []domain.DeliveryEntry
	Bills       map[string]domain.Bill
	Payments    []domain.Payment
	Adjustments []domain.Adjustment
	Changes     []Change // sync log
}

type Change struct {
	Cursor    int64       `json:"cursor"`
	Entity    string      `json:"entity"`
	EntityID  string      `json:"entityId"`
	Op        string      `json:"op"`
	Payload   any         `json:"payload"`
	CreatedAt time.Time   `json:"createdAt"`
}

func NewMemory() *Memory {
	return &Memory{Customers: map[string]domain.Customer{}, Bills: map[string]domain.Bill{}}
}

func (m *Memory) now() time.Time { return time.Now().UTC() }
func (m *Memory) nextCursor() int64 { return int64(len(m.Changes) + 1) }

func (m *Memory) log(entity, id, op string, payload any) {
	m.Changes = append(m.Changes, Change{Cursor: m.nextCursor(), Entity: entity, EntityID: id, Op: op, Payload: payload, CreatedAt: m.now()})
}

func (m *Memory) UpsertCustomer(c domain.Customer) domain.Customer {
	m.mu.Lock(); defer m.mu.Unlock()
	m.Customers[c.ID] = c
	m.log("customer", c.ID, "upsert", c)
	return c
}
func (m *Memory) GetCustomer(id string) (domain.Customer, error) {
	m.mu.Lock(); defer m.mu.Unlock()
	c, ok := m.Customers[id]; if !ok { return domain.Customer{}, ErrNotFound }; return c, nil
}
func (m *Memory) ListCustomers() []domain.Customer {
	m.mu.Lock(); defer m.mu.Unlock()
	out := make([]domain.Customer, 0, len(m.Customers))
	for _, c := range m.Customers { out = append(out, c) }
	sort.Slice(out, func(i,j int) bool { if out[i].IsArchived!=out[j].IsArchived { return !out[i].IsArchived }; return out[i].Name < out[j].Name })
	return out
}
func (m *Memory) AddRateCard(r domain.RateCard) domain.RateCard {
	m.mu.Lock(); defer m.mu.Unlock()
	replaced := false
	for i := range m.RateCards { if m.RateCards[i].CustomerID==r.CustomerID && m.RateCards[i].EffectiveFrom==r.EffectiveFrom { m.RateCards[i]=r; replaced=true; break } }
	if !replaced { m.RateCards = append(m.RateCards, r) }
	m.log("rate_card", r.ID, "upsert", r)
	return r
}
func (m *Memory) ListRateCards() []domain.RateCard { m.mu.Lock(); defer m.mu.Unlock(); out := append([]domain.RateCard{}, m.RateCards...); return out }

func (m *Memory) UpsertDelivery(e domain.DeliveryEntry) (domain.DeliveryEntry, error) {
	m.mu.Lock(); defer m.mu.Unlock()
	// finalisation lock: block regular edits by creating adjustment instead? For API we reject & let client use adjustment endpoint.
	month := e.DeliveryDate[:7]
	for _, b := range m.Bills {
		if b.CustomerID==e.CustomerID && b.PeriodStart==month+"-01" && b.Status==domain.BillFinalised && !e.IsExtra {
			return domain.DeliveryEntry{}, ErrBillFinalised
		}
	}
	// upsert by (customer,date,isExtra=false) for regular; extras by id
	found := -1
	for i := range m.Deliveries {
		d := m.Deliveries[i]
		if e.IsExtra { if d.ID == e.ID { found = i; break } } else if d.CustomerID==e.CustomerID && d.DeliveryDate==e.DeliveryDate && !d.IsExtra { found = i; e.ID = d.ID; break }
	}
	if found >= 0 { m.Deliveries[found] = e } else { m.Deliveries = append(m.Deliveries, e) }
	m.log("delivery_entry", e.ID, "upsert", e)
	return e, nil
}
func (m *Memory) ListDeliveries(customerID, from, to string) []domain.DeliveryEntry {
	m.mu.Lock(); defer m.mu.Unlock()
	out := []domain.DeliveryEntry{}
	for _, d := range m.Deliveries {
		if customerID != "" && d.CustomerID != customerID { continue }
		if from != "" && d.DeliveryDate < from { continue }
		if to != "" && d.DeliveryDate > to { continue }
		out = append(out, d)
	}
	sort.Slice(out, func(i,j int) bool { if out[i].DeliveryDate==out[j].DeliveryDate { return out[i].CustomerID < out[j].CustomerID }; return out[i].DeliveryDate < out[j].DeliveryDate })
	return out
}
func (m *Memory) AddPause(p domain.Pause) domain.Pause { m.mu.Lock(); defer m.mu.Unlock(); m.Pauses = append(m.Pauses, p); m.log("pause", p.ID, "upsert", p); return p }
func (m *Memory) ListPauses() []domain.Pause { m.mu.Lock(); defer m.mu.Unlock(); return append([]domain.Pause{}, m.Pauses...) }

func (m *Memory) AddPayment(p domain.Payment) domain.Payment { m.mu.Lock(); defer m.mu.Unlock(); m.Payments = append(m.Payments, p); m.log("payment", p.ID, "upsert", p); return p }
func (m *Memory) ListPayments(customerID string) []domain.Payment {
	m.mu.Lock(); defer m.mu.Unlock(); out := []domain.Payment{}
	for _, p := range m.Payments { if customerID=="" || p.CustomerID==customerID { out = append(out, p) } }
	sort.Slice(out, func(i,j int) bool { return out[i].PaidOn > out[j].PaidOn })
	return out
}
func (m *Memory) AddAdjustment(a domain.Adjustment) domain.Adjustment { m.mu.Lock(); defer m.mu.Unlock(); m.Adjustments = append(m.Adjustments, a); m.log("adjustment", a.ID, "upsert", a); return a }
func (m *Memory) ListAdjustments() []domain.Adjustment { m.mu.Lock(); defer m.mu.Unlock(); return append([]domain.Adjustment{}, m.Adjustments...) }

func (m *Memory) GenerateBill(customerID, month, today, vendorRounding string) (domain.Bill, error) {
	m.mu.Lock(); defer m.mu.Unlock()
	c, ok := m.Customers[customerID]; if !ok { return domain.Bill{}, ErrNotFound }
	// don't overwrite finalised
	for _, b := range m.Bills { if b.CustomerID==customerID && b.PeriodStart==month+"-01" && b.Status==domain.BillFinalised { return b, nil } }
	bill := domain.ComputeBill(domain.BillingInput{Customer:c, Month:month, Today:today, Entries:m.Deliveries, RateCards:m.RateCards, Pauses:m.Pauses, Payments:m.Payments, Bills:mapToSlice(m.Bills), Adjustments:m.Adjustments, VendorRounding:vendorRounding})
	// preserve existing id/status draft
	for _, existing := range m.Bills { if existing.CustomerID==customerID && existing.PeriodStart==bill.PeriodStart && existing.Status==domain.BillDraft { bill.ID = existing.ID; bill.Status = domain.BillDraft; break } }
	if bill.ID == "" { bill.ID = "bill-" + customerID + "-" + month }
	m.Bills[bill.ID] = bill
	m.log("bill", bill.ID, "upsert", bill)
	return bill, nil
}
func (m *Memory) FinaliseBill(id string, today, vendorRounding string) (domain.Bill, error) {
	m.mu.Lock(); defer m.mu.Unlock()
	b, ok := m.Bills[id]; if !ok { return domain.Bill{}, ErrNotFound }
	if b.Status == domain.BillFinalised { return b, nil }
	c, ok := m.Customers[b.CustomerID]; if !ok { return domain.Bill{}, ErrNotFound }
	month := b.PeriodStart[:7]
	recalc := domain.ComputeBill(domain.BillingInput{Customer:c, Month:month, Today:today, Entries:m.Deliveries, RateCards:m.RateCards, Pauses:m.Pauses, Payments:m.Payments, Bills:mapToSlice(m.Bills), Adjustments:m.Adjustments, VendorRounding:vendorRounding})
	recalc.ID = b.ID; recalc.Status = domain.BillFinalised; recalc.FinalisedAt = m.now().Format(time.RFC3339)
	m.Bills[b.ID] = recalc
	// mark targeted adjustments applied
	for i := range m.Adjustments { if m.Adjustments[i].CustomerID==b.CustomerID && m.Adjustments[i].TargetMonth==month && m.Adjustments[i].AppliedToBillID==nil { idcopy := b.ID; m.Adjustments[i].AppliedToBillID = &idcopy } }
	m.log("bill", b.ID, "upsert", recalc)
	return recalc, nil
}
func (m *Memory) ListBills(month, customerID string) []domain.Bill {
	m.mu.Lock(); defer m.mu.Unlock(); out := []domain.Bill{}
	for _, b := range m.Bills {
		if month != "" && b.PeriodStart[:7] != month { continue }
		if customerID != "" && b.CustomerID != customerID { continue }
		out = append(out, b)
	}
	sort.Slice(out, func(i,j int) bool { if out[i].PeriodStart==out[j].PeriodStart { return out[i].CustomerID < out[j].CustomerID }; return out[i].PeriodStart > out[j].PeriodStart })
	return out
}
func (m *Memory) GetBill(id string) (domain.Bill, error) { m.mu.Lock(); defer m.mu.Unlock(); b,ok:=m.Bills[id]; if !ok { return domain.Bill{}, ErrNotFound }; return b,nil }

func (m *Memory) UpsertBill(b domain.Bill) domain.Bill {
	m.mu.Lock(); defer m.mu.Unlock()
	m.Bills[b.ID] = b
	m.log("bill", b.ID, "upsert", b)
	return b
}

func (m *Memory) ChangesSince(cursor int64) []Change {
	m.mu.Lock(); defer m.mu.Unlock(); out := []Change{}
	for _, c := range m.Changes { if c.Cursor > cursor { out = append(out, c) } }
	return out
}

func mapToSlice(m map[string]domain.Bill) []domain.Bill { out := make([]domain.Bill,0,len(m)); for _,v := range m { out = append(out,v) }; return out }
