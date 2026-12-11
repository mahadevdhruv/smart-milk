package store

import "smartmilk/api/internal/domain"

// Store is the persistence contract used by handlers.
// Memory implements it for dev/tests; a Postgres implementation can be added next.
type Store interface {
	UpsertCustomer(c domain.Customer) domain.Customer
	GetCustomer(id string) (domain.Customer, error)
	ListCustomers() []domain.Customer
	AddRateCard(r domain.RateCard) domain.RateCard
	ListRateCards() []domain.RateCard
	UpsertDelivery(e domain.DeliveryEntry) (domain.DeliveryEntry, error)
	ListDeliveries(customerID, from, to string) []domain.DeliveryEntry
	AddPause(p domain.Pause) domain.Pause
	ListPauses() []domain.Pause
	AddPayment(p domain.Payment) domain.Payment
	ListPayments(customerID string) []domain.Payment
	AddAdjustment(a domain.Adjustment) domain.Adjustment
	ListAdjustments() []domain.Adjustment
	GenerateBill(customerID, month, today, vendorRounding string) (domain.Bill, error)
	FinaliseBill(id string, today, vendorRounding string) (domain.Bill, error)
	ListBills(month, customerID string) []domain.Bill
	GetBill(id string) (domain.Bill, error)
	UpsertBill(b domain.Bill) domain.Bill
	ChangesSince(cursor int64) []Change
}
