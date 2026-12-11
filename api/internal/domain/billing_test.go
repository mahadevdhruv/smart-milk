package domain

import "testing"

func TestComputeBill_BasicAndRounding(t *testing.T) {
	c := Customer{ID: "c1", VendorID: "v1", Name: "Asha", DefaultQty: 1, Rounding: "nearest_rupee", StartDate: "2026-12-01"}
	rates := []RateCard{{CustomerID: "c1", Rate: 62.5, EffectiveFrom: "2026-12-01"}}
	entries := []DeliveryEntry{
		{CustomerID: "c1", DeliveryDate: "2026-12-01", Status: StatusDelivered, Qty: 1},
		{CustomerID: "c1", DeliveryDate: "2026-12-02", Status: StatusDelivered, Qty: 1},
		{CustomerID: "c1", DeliveryDate: "2026-12-03", Status: StatusSkipped, Qty: 0},
	}
	// Today=2026-12-05 => day 4 is past unrecorded and auto-resolves as delivered (1L);
	// day 5 is today (planned, not billed); days 6+ future planned.
	bill := ComputeBill(BillingInput{Customer: c, Month: "2026-12", Today: "2026-12-05", Entries: entries, RateCards: rates, VendorRounding: "none"})
	if bill.TotalQty != 3 {
		t.Fatalf("qty=%v", bill.TotalQty)
	}
	if bill.AmountDue != 187.5 {
		t.Fatalf("amountDue=%v", bill.AmountDue)
	}
	// nearest rupee rounding applies to payable
	if bill.AmountPayable != 188 || bill.RoundingDiff != 0.5 {
		t.Fatalf("payable=%v rounding=%v", bill.AmountPayable, bill.RoundingDiff)
	}
}

func TestResolveState_Precedence(t *testing.T) {
	c := Customer{ID: "c1", DefaultQty: 1.5}
	pauses := []Pause{{CustomerIDs: []string{"c1"}, StartDate: "2026-12-10", EndDate: "2026-12-12"}}
	entries := []DeliveryEntry{{CustomerID: "c1", DeliveryDate: "2026-12-10", Status: StatusDelivered, Qty: 2}}

	got := ResolveState(c, "2026-12-10", "2026-12-09", entries, pauses)
	if got.Status != "delivered" || got.Source != "record" {
		t.Fatalf("record should win: %+v", got)
	}
	got = ResolveState(c, "2026-12-11", "2026-12-09", entries, pauses)
	if got.Status != "paused" || got.Source != "pause" {
		t.Fatalf("pause expected: %+v", got)
	}
	got = ResolveState(c, "2026-12-15", "2026-12-09", nil, nil)
	if got.Status != "planned" {
		t.Fatalf("future planned expected: %+v", got)
	}
}

func TestComputeBill_StartDateAndExtra(t *testing.T) {
	c := Customer{ID: "c1", VendorID: "v1", DefaultQty: 1, StartDate: "2026-12-05"}
	rates := []RateCard{{CustomerID: "c1", Rate: 50, EffectiveFrom: "2026-12-01"}}
	entries := []DeliveryEntry{{CustomerID: "c1", DeliveryDate: "2026-12-05", Status: StatusDelivered, Qty: 1, IsExtra: true}}
	bill := ComputeBill(BillingInput{Customer: c, Month: "2026-12", Today: "2026-12-06", Entries: entries, RateCards: rates, VendorRounding: "none"})
	// only from 5th: 5th planned? today is 6th so 5th unrecorded resolves as delivered (1L) + extra 1L = 2L; 6th is today => planned (not billed as delivered by resolve? planned not counted)
	// 5th: regular auto-delivered 1L + extra 1L = 100; 6th planned ignored
	if bill.TotalQty != 2 {
		t.Fatalf("qty=%v lines=%+v", bill.TotalQty, bill.Lines)
	}
	if bill.AmountDue != 100 {
		t.Fatalf("amountDue=%v", bill.AmountDue)
	}
}
