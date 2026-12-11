package domain

import (
	"math"
	"sort"
	"time"
)

func round2(v float64) float64 { return math.Round(v*100) / 100 }

func parseDate(s string) (time.Time, error) {
	return time.Parse("2006-01-02", s)
}

func isoDate(t time.Time) string { return t.Format("2006-01-02") }

func monthStart(month string) string { return month + "-01" }

func monthEnd(month string) string {
	t, err := time.Parse("2006-01", month)
	if err != nil {
		return month + "-28"
	}
	// last day of month
	end := t.AddDate(0, 1, 0).AddDate(0, 0, -1)
	return isoDate(end)
}

func daysInMonth(month string) int {
	t, err := time.Parse("2006-01", month)
	if err != nil {
		return 30
	}
	return t.AddDate(0, 1, 0).Add(-time.Hour * 24).Day()
}

func monthKey(date string) string {
	if len(date) >= 7 {
		return date[:7]
	}
	return date
}

func isFuture(date string, today string) bool { return date > today }

func RateFor(cards []RateCard, customerID, date string) float64 {
	bestDate := ""
	bestRate := 0.0
	for _, c := range cards {
		if c.CustomerID != customerID {
			continue
		}
		if c.EffectiveFrom <= date && c.EffectiveFrom >= bestDate {
			bestDate = c.EffectiveFrom
			bestRate = c.Rate
		}
	}
	return bestRate
}

func ActivePause(pauses []Pause, customerID, date string) *Pause {
	for i := range pauses {
		p := pauses[i]
		if p.CancelledAt != nil && *p.CancelledAt != "" {
			continue
		}
		if date < p.StartDate || date > p.EndDate {
			continue
		}
		for _, id := range p.CustomerIDs {
			if id == customerID {
				return &p
			}
		}
	}
	return nil
}

func ScheduledQty(c Customer, date string) float64 {
	t, err := parseDate(date)
	if err == nil && c.WeeklySchedule != nil {
		wd := int(t.Weekday()) // Sun=0
		if q, ok := c.WeeklySchedule[wd]; ok {
			return round2(q)
		}
	}
	return round2(c.DefaultQty)
}

func findRegular(entries []DeliveryEntry, customerID, date string) *DeliveryEntry {
	for i := range entries {
		e := entries[i]
		if e.CustomerID == customerID && e.DeliveryDate == date && !e.IsExtra {
			return &e
		}
	}
	return nil
}

func extrasFor(entries []DeliveryEntry, customerID, date string) []DeliveryEntry {
	out := []DeliveryEntry{}
	for _, e := range entries {
		if e.CustomerID == customerID && e.DeliveryDate == date && e.IsExtra {
			out = append(out, e)
		}
	}
	return out
}

type ResolvedDay struct {
	Status  string         `json:"status"` // delivered|skipped|paused|planned
	Qty     float64        `json:"qty"`
	Entry   *DeliveryEntry `json:"entry,omitempty"`
	Extras  []DeliveryEntry `json:"extras"`
	Source  string         `json:"source"` // record|pause|schedule
}

// ResolveState applies the frozen precedence rules.
func ResolveState(c Customer, date string, today string, entries []DeliveryEntry, pauses []Pause) ResolvedDay {
	reg := findRegular(entries, c.ID, date)
	extras := extrasFor(entries, c.ID, date)
	if reg != nil {
		return ResolvedDay{Status: string(reg.Status), Qty: round2(reg.Qty), Entry: reg, Extras: extras, Source: "record"}
	}
	if p := ActivePause(pauses, c.ID, date); p != nil {
		return ResolvedDay{Status: "paused", Qty: 0, Extras: extras, Source: "pause"}
	}
	status := "delivered"
	if isFuture(date, today) || date == today {
		status = "planned"
	}
	return ResolvedDay{Status: status, Qty: ScheduledQty(c, date), Extras: extras, Source: "schedule"}
}

// BillingInput is the minimum data needed to compute a bill deterministically.
type BillingInput struct {
	Customer    Customer
	Month       string // YYYY-MM
	Today       string
	Entries     []DeliveryEntry
	RateCards   []RateCard
	Pauses      []Pause
	Payments    []Payment
	Bills       []Bill
	Adjustments []Adjustment
	VendorRounding string // none|nearest_rupee
}

func ComputeBill(in BillingInput) Bill {
	start := monthStart(in.Month)
	end := monthEnd(in.Month)
	lines := []BillLine{}
	totalQty := 0.0
	amountDue := 0.0

	for day := 1; day <= daysInMonth(in.Month); day++ {
		date := in.Month + "-" + two(day)
		if in.Customer.StartDate != "" && date < in.Customer.StartDate {
			continue
		}
		if in.Customer.EndDate != "" && date > in.Customer.EndDate {
			continue
		}
		st := ResolveState(in.Customer, date, in.Today, in.Entries, in.Pauses)
		rate := RateFor(in.RateCards, in.Customer.ID, date)
		if st.Status == "delivered" && st.Qty > 0 {
			amt := round2(st.Qty * rate)
			lines = append(lines, BillLine{Date: date, Kind: "regular", Qty: round2(st.Qty), Rate: rate, Amount: amt})
			totalQty = round2(totalQty + st.Qty)
			amountDue = round2(amountDue + amt)
		}
		for _, ex := range st.Extras {
			amt := round2(ex.Qty * rate)
			lines = append(lines, BillLine{Date: date, Kind: "extra", Qty: round2(ex.Qty), Rate: rate, Amount: amt, Note: ex.Note})
			totalQty = round2(totalQty + ex.Qty)
			amountDue = round2(amountDue + amt)
		}
	}

	prevBalance := outstandingBefore(in.Customer.ID, start, in.Bills, in.Payments)
	adjustments := 0.0
	for _, a := range in.Adjustments {
		if a.CustomerID != in.Customer.ID || a.AppliedToBillID != nil {
			continue
		}
		if a.TargetMonth == in.Month || a.Month == in.Month {
			adjustments = round2(adjustments + a.Amount)
		}
	}
	paymentsInPeriod := 0.0
	for _, p := range in.Payments {
		if p.CustomerID == in.Customer.ID && p.PaidOn >= start && p.PaidOn <= end {
			paymentsInPeriod = round2(paymentsInPeriod + p.Amount)
		}
	}
	payable := round2(amountDue + prevBalance + adjustments - paymentsInPeriod)
	roundingDiff := 0.0
	mode := in.Customer.Rounding
	if mode == "inherit" || mode == "" {
		mode = in.VendorRounding
	}
	if mode == "nearest_rupee" {
		rounded := math.Round(payable)
		roundingDiff = round2(rounded - payable)
		payable = rounded
	}

	return Bill{
		CustomerID:       in.Customer.ID,
		VendorID:         in.Customer.VendorID,
		PeriodStart:      start,
		PeriodEnd:        end,
		TotalQty:         round2(totalQty),
		AmountDue:        round2(amountDue),
		PreviousBalance:  round2(prevBalance),
		Adjustments:      round2(adjustments),
		PaymentsInPeriod: round2(paymentsInPeriod),
		RoundingDiff:     roundingDiff,
		AmountPayable:    round2(payable),
		Status:           BillDraft,
		Lines:            lines,
	}
}

func outstandingBefore(customerID, beforeDate string, bills []Bill, payments []Payment) float64 {
	finalised := []Bill{}
	for _, b := range bills {
		if b.CustomerID == customerID && b.Status == BillFinalised && b.PeriodEnd < beforeDate {
			finalised = append(finalised, b)
		}
	}
	sort.Slice(finalised, func(i, j int) bool { return finalised[i].PeriodStart < finalised[j].PeriodStart })
	if len(finalised) == 0 {
		sum := 0.0
		for _, p := range payments {
			if p.CustomerID == customerID && p.PaidOn < beforeDate {
				sum = round2(sum + p.Amount)
			}
		}
		return round2(-sum)
	}
	last := finalised[len(finalised)-1]
	after := 0.0
	for _, p := range payments {
		if p.CustomerID == customerID && p.PaidOn > last.PeriodEnd && p.PaidOn < beforeDate {
			after = round2(after + p.Amount)
		}
	}
	return round2(last.AmountPayable - after)
}

func CustomerOutstanding(customerID string, bills []Bill, payments []Payment, adjustments []Adjustment) float64 {
	finalised := []Bill{}
	for _, b := range bills {
		if b.CustomerID == customerID && b.Status == BillFinalised {
			finalised = append(finalised, b)
		}
	}
	sort.Slice(finalised, func(i, j int) bool { return finalised[i].PeriodStart < finalised[j].PeriodStart })
	base := 0.0
	after := 0.0
	if len(finalised) > 0 {
		last := finalised[len(finalised)-1]
		base = last.AmountPayable
		for _, p := range payments {
			if p.CustomerID == customerID && p.PaidOn > last.PeriodEnd {
				after = round2(after + p.Amount)
			}
		}
	} else {
		for _, p := range payments {
			if p.CustomerID == customerID {
				after = round2(after + p.Amount)
			}
		}
	}
	pendingAdj := 0.0
	for _, a := range adjustments {
		if a.CustomerID == customerID && a.AppliedToBillID == nil {
			pendingAdj = round2(pendingAdj + a.Amount)
		}
	}
	return round2(base - after + pendingAdj)
}

func two(n int) string {
	if n < 10 {
		return "0" + string(rune('0'+n))
	}
	return string(rune('0'+n/10)) + string(rune('0'+n%10))
}
