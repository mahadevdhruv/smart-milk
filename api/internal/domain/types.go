package domain

type DeliveryStatus string

const (
	StatusDelivered DeliveryStatus = "delivered"
	StatusSkipped   DeliveryStatus = "skipped"
	StatusPaused    DeliveryStatus = "paused"
)

type BillStatus string

const (
	BillDraft     BillStatus = "draft"
	BillFinalised BillStatus = "finalised"
	BillVoid      BillStatus = "void"
)

type Customer struct {
	ID             string         `json:"id"`
	VendorID       string         `json:"vendorId"`
	Name           string         `json:"name"`
	DefaultQty     float64        `json:"defaultQty"`
	WeeklySchedule map[int]float64 `json:"weeklySchedule,omitempty"` // 0=Sun..6=Sat
	Rounding       string         `json:"rounding"`                  // inherit|none|nearest_rupee
	StartDate      string         `json:"startDate,omitempty"`
	EndDate        string         `json:"endDate,omitempty"`
	IsArchived     bool           `json:"isArchived"`
}

type RateCard struct {
	ID            string  `json:"id"`
	CustomerID    string  `json:"customerId"`
	Rate          float64 `json:"rate"`
	EffectiveFrom string  `json:"effectiveFrom"` // YYYY-MM-DD
}

type Pause struct {
	ID          string   `json:"id"`
	CustomerIDs []string `json:"customerIds"`
	StartDate   string   `json:"startDate"`
	EndDate     string   `json:"endDate"`
	CancelledAt *string  `json:"cancelledAt,omitempty"`
}

type DeliveryEntry struct {
	ID           string         `json:"id"`
	CustomerID   string         `json:"customerId"`
	DeliveryDate string         `json:"deliveryDate"`
	Status       DeliveryStatus `json:"status"`
	Qty          float64        `json:"qty"`
	IsExtra      bool           `json:"isExtra"`
	Note         string         `json:"note,omitempty"`
}

type BillLine struct {
	Date   string  `json:"date"`
	Kind   string  `json:"kind"` // regular|extra
	Qty    float64 `json:"qty"`
	Rate   float64 `json:"rate"`
	Amount float64 `json:"amount"`
	Note   string  `json:"note,omitempty"`
}

type Bill struct {
	ID               string     `json:"id"`
	VendorID         string     `json:"vendorId"`
	CustomerID       string     `json:"customerId"`
	PeriodStart      string     `json:"periodStart"`
	PeriodEnd        string     `json:"periodEnd"`
	TotalQty         float64    `json:"totalQty"`
	AmountDue        float64    `json:"amountDue"`
	PreviousBalance  float64    `json:"previousBalance"`
	Adjustments      float64    `json:"adjustments"`
	PaymentsInPeriod float64    `json:"paymentsInPeriod"`
	RoundingDiff     float64    `json:"roundingDiff"`
	AmountPayable    float64    `json:"amountPayable"`
	Status           BillStatus `json:"status"`
	Lines            []BillLine `json:"lines"`
	FinalisedAt      string     `json:"finalisedAt,omitempty"`
}

type Payment struct {
	ID         string  `json:"id"`
	CustomerID string  `json:"customerId"`
	BillID     *string `json:"billId,omitempty"`
	Amount     float64 `json:"amount"`
	PaidOn     string  `json:"paidOn"`
}

type Adjustment struct {
	ID              string  `json:"id"`
	CustomerID      string  `json:"customerId"`
	Month           string  `json:"month"`
	TargetMonth     string  `json:"targetMonth,omitempty"`
	Amount          float64 `json:"amount"`
	AppliedToBillID *string `json:"appliedToBillId,omitempty"`
}
