/* Smart Milk — offline-first browser MVP
 * Implements Phase 1 workflows from 01_End_to_End_Documentation.md
 * using the Monsoon Teal & Mist design tokens.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'smart-milk-v1';
  var S = null;
  var currentRoute = 'today';
  var selectedDate = isoDate(new Date());
  var selectedMonth = monthKey(selectedDate);
  var calendarMonth = selectedMonth;
  var customerSearch = '';
  var showArchived = false;
  var syncTimer = null;
  var lastFocused = null;

  var STATUS = {
    delivered: { icon: 'check_circle', label: 'status.delivered' },
    skipped: { icon: 'block', label: 'status.skipped' },
    paused: { icon: 'pause_circle', label: 'status.paused' },
    extra: { icon: 'add_circle', label: 'status.extra' },
    planned: { icon: 'schedule', label: 'status.planned' },
    pending: { icon: 'pending', label: 'status.pending' },
    draft: { icon: 'edit_note', label: 'status.draft' },
    finalised: { icon: 'lock', label: 'status.finalised' }
  };

  var I18N = {
    en: {
      'app.tag': 'Your milk records, in your pocket',
      'tab.today': 'Today', 'tab.customers': 'Customers', 'tab.billing': 'Billing', 'tab.settings': 'Settings',
      'eyebrow.daily': 'Daily delivery', 'eyebrow.people': 'Customer directory', 'eyebrow.money': 'Monthly money', 'eyebrow.config': 'Business settings',
      'sync.synced': 'Synced', 'sync.pending': 'Syncing…', 'sync.offline': 'Offline. Saved on phone.', 'sync.attention': 'Needs attention', 'sync.error': 'Sync failed. Tap to retry.',
      'status.delivered': 'Delivered', 'status.skipped': 'Skipped', 'status.paused': 'Paused', 'status.extra': 'Extra', 'status.planned': 'Planned', 'status.pending': 'Not marked', 'status.draft': 'Draft', 'status.finalised': 'Finalised',
      'common.add': 'Add', 'common.save': 'Save', 'common.cancel': 'Cancel', 'common.close': 'Close', 'common.edit': 'Edit', 'common.view': 'View', 'common.search': 'Search',
      'common.name': 'Name', 'common.mobile': 'Mobile', 'common.address': 'Address', 'common.notes': 'Notes', 'common.date': 'Date', 'common.amount': 'Amount', 'common.mode': 'Mode', 'common.reference': 'Reference', 'common.all': 'All', 'common.active': 'Active', 'common.archived': 'Archived', 'common.actions': 'Actions', 'common.total': 'Total', 'common.today': 'Today', 'common.yes': 'Yes', 'common.no': 'No',
      'today.subtitle': 'One tap per customer. Everything saved offline.',
      'today.markRest': 'Mark rest delivered', 'today.addExtra': 'Extra', 'today.delivered': 'Delivered', 'today.notMarked': 'Not marked', 'today.litres': 'Litres today', 'today.extras': 'Extra deliveries', 'today.empty': 'No active customers yet. Add your first customer to start the day.',
      'today.future': 'Future date', 'today.futureNote': 'Future days are pre-filled only. Mark deliveries on or before today.',
      'cust.subtitle': 'Names, quantities, rates and balances in one place.', 'cust.add': 'Add customer', 'cust.search': 'Search by name or mobile', 'cust.defaultQty': 'Default qty', 'cust.rate': 'Rate', 'cust.outstanding': 'Outstanding', 'cust.empty': 'No customers found.', 'cust.archive': 'Archive', 'cust.restore': 'Restore', 'cust.calendar': 'Calendar', 'cust.bills': 'Bills', 'cust.payments': 'Payments', 'cust.pause': 'Pause', 'cust.payment': 'Record payment', 'cust.generateBill': 'Generate bill',
      'form.defaultQty': 'Default daily quantity (L)', 'form.rate': 'Rate per litre (₹)', 'form.effectiveFrom': 'Effective from', 'form.rounding': 'Rounding', 'form.showQr': 'Show UPI QR on statements', 'form.weeklySchedule': 'Weekday quantities (optional)', 'form.startDate': 'Start date', 'form.endDate': 'End date', 'form.customers': 'Customers', 'form.businessName': 'Business name', 'form.upiId': 'UPI ID', 'form.footerText': 'Statement footer text', 'form.roundNone': 'None — show paise', 'form.roundNearest': 'Round payable to nearest ₹', 'form.language': 'Language', 'form.theme': 'Appearance', 'form.light': 'Light', 'form.dark': 'Dark',
      'bill.subtitle': 'Generate, review and finalise monthly bills.', 'bill.month': 'Billing month', 'bill.generateAll': 'Generate all bills', 'bill.generate': 'Generate bill', 'bill.totalLitres': 'Total litres', 'bill.amountDue': 'Amount due', 'bill.previous': 'Carried forward', 'bill.adjustments': 'Adjustments', 'bill.payments': 'Payments received', 'bill.payable': 'Amount payable', 'bill.lines': 'Daily lines', 'bill.finalise': 'Finalise bill', 'bill.share': 'Share statement', 'bill.statement': 'Statement preview', 'bill.empty': 'No bills for this month yet.', 'bill.finalisedOn': 'Finalised on', 'bill.rounding': 'Rounding adjustment', 'bill.unfinalisedNote': 'Finalise the bill to fix the amount on the UPI QR.',
      'set.subtitle': 'Profile, language, sync and backups.', 'set.profile': 'Business profile', 'set.prefs': 'Billing preferences', 'set.sync': 'Sync & backup', 'set.outbox': 'Waiting to sync', 'set.lastSync': 'Last sync', 'set.never': 'Never', 'set.syncNow': 'Sync now', 'set.offline': 'Simulate offline', 'set.exportJson': 'Export JSON backup', 'set.exportCsv': 'Export customers CSV', 'set.reset': 'Reset demo data', 'set.audit': 'Audit entries',
      'sheet.customerDetails': 'Customer details', 'sheet.editCustomer': 'Edit customer', 'sheet.addCustomer': 'New customer', 'sheet.pause': 'Pause deliveries', 'sheet.payment': 'Record payment', 'sheet.sync': 'Sync status', 'sheet.day': 'Edit delivery day', 'sheet.statement': 'Monthly statement', 'sheet.bill': 'Bill details', 'sheet.extra': 'Add extra delivery',
      'stmt.title': 'Monthly statement', 'stmt.period': 'Billing month', 'stmt.customer': 'Customer', 'stmt.deliveredDays': 'Delivered days', 'stmt.skippedDays': 'Skipped days', 'stmt.pausedDays': 'Paused days', 'stmt.extraDays': 'Extra deliveries', 'stmt.payNow': 'Scan to pay', 'stmt.upi': 'UPI ID', 'stmt.generated': 'Generated', 'stmt.informational': 'Informational statement — not a tax invoice.', 'stmt.download': 'Download statement', 'stmt.print': 'Print / save as PDF',
      'msg.marked': 'Delivery saved on this phone.', 'msg.qty': 'Quantity updated.', 'msg.rest': 'Marked {n} customers delivered.', 'msg.future': 'Future dates cannot be marked delivered.', 'msg.saved': 'Saved on this phone.', 'msg.synced': 'All changes synced.', 'msg.offline': 'Offline — change saved on this phone.', 'msg.finalised': 'Bill finalised and locked.', 'msg.locked': 'Bill is locked. Adjustment added to next bill.', 'msg.generated': 'Generated {n} draft bills.', 'msg.payment': 'Payment recorded.', 'msg.pause': 'Pause saved.', 'msg.exported': 'File downloaded.', 'msg.reset': 'Demo data restored.', 'msg.invalidQty': 'Quantity must be in steps of 0.25 L.', 'msg.invalidDate': 'Check the dates.', 'msg.nameRequired': 'Name is required.', 'msg.alreadySynced': 'Nothing waiting to sync.', 'msg.clipboard': 'Statement copied. Open WhatsApp and paste it.', 'msg.shareError': 'Share sheet unavailable. Use Download instead.', 'msg.confirmFinalise': 'Finalise this bill? It will be locked.', 'msg.confirmReset': 'Reset all local data and restore demo data?',
      'sync.sheetNote': 'Changes are saved on this phone first, then queued for the server.', 'sync.queue': 'Queued changes', 'sync.empty': 'Queue is empty. Everything is synced.',
      'day.status': 'Delivery status', 'day.qty': 'Quantity (L)', 'day.note': 'Note', 'day.save': 'Save day',
      'week.0': 'Sun', 'week.1': 'Mon', 'week.2': 'Tue', 'week.3': 'Wed', 'week.4': 'Thu', 'week.5': 'Fri', 'week.6': 'Sat'
    },
    hi: {
      'app.tag': 'आपके दूध के रिकॉर्ड, आपकी जेब में',
      'tab.today': 'आज', 'tab.customers': 'ग्राहक', 'tab.billing': 'बिल', 'tab.settings': 'सेटिंग्स',
      'eyebrow.daily': 'दैनिक डिलीवरी', 'eyebrow.people': 'ग्राहक सूची', 'eyebrow.money': 'मासिक हिसाब', 'eyebrow.config': 'व्यवसाय सेटिंग्स',
      'sync.synced': 'सिंक हो गया', 'sync.pending': 'सिंक हो रहा…', 'sync.offline': 'ऑफ़लाइन। फ़ोन में सहेजा गया।', 'sync.attention': 'ध्यान चाहिए',
      'status.delivered': 'पहुँचाया', 'status.skipped': 'छोड़ा', 'status.paused': 'रोकना', 'status.extra': 'अतिरिक्त', 'status.planned': 'निर्धारित', 'status.pending': 'चिह्नित नहीं', 'status.draft': 'ड्राफ्ट', 'status.finalised': 'अंतिम',
      'common.add': 'जोड़ें', 'common.save': 'सहेजें', 'common.cancel': 'रद्द करें', 'common.close': 'बंद करें', 'common.edit': 'संपादित', 'common.view': 'देखें', 'common.search': 'खोजें', 'common.name': 'नाम', 'common.mobile': 'मोबाइल', 'common.address': 'पता', 'common.date': 'तारीख', 'common.amount': 'राशि', 'common.mode': 'माध्यम', 'common.all': 'सभी', 'common.active': 'सक्रिय', 'common.archived': 'संग्रहीत', 'common.today': 'आज',
      'today.subtitle': 'एक टैप, हर ग्राहक। सब कुछ ऑफ़लाइन सहेजा गया।', 'today.markRest': 'बाकी सभी पहुँचाया करें', 'today.addExtra': 'अतिरिक्त', 'today.delivered': 'पहुँचाया', 'today.notMarked': 'चिह्नित नहीं', 'today.litres': 'आज के लीटर', 'today.extras': 'अतिरिक्त डिलीवरी', 'today.future': 'भविष्य की तारीख',
      'cust.subtitle': 'नाम, मात्रा, दर और बकाया एक ही जगह।', 'cust.add': 'ग्राहक जोड़ें', 'cust.search': 'नाम या मोबाइल खोजें', 'cust.defaultQty': 'डिफ़ॉल्ट मात्रा', 'cust.rate': 'दर', 'cust.outstanding': 'बकाया', 'cust.calendar': 'कैलेंडर', 'cust.bills': 'बिल', 'cust.payments': 'भुगतान', 'cust.pause': 'रोकें', 'cust.payment': 'भुगतान दर्ज करें', 'cust.generateBill': 'बिल बनाएँ',
      'form.defaultQty': 'रोज़ की मात्रा (लीटर)', 'form.rate': 'प्रति लीटर दर (₹)', 'form.effectiveFrom': 'प्रभावी तारीख', 'form.rounding': 'गोलाई', 'form.showQr': 'बिल पर UPI QR दिखाएँ', 'form.startDate': 'शुरू की तारीख', 'form.endDate': 'अंतिम तारीख', 'form.customers': 'ग्राहक', 'form.businessName': 'व्यवसाय का नाम', 'form.upiId': 'UPI ID', 'form.language': 'भाषा', 'form.light': 'हल्का', 'form.dark': 'गहरा',
      'bill.subtitle': 'मासिक बिल बनाएँ, देखें और अंतिम करें।', 'bill.generateAll': 'सभी बिल बनाएँ', 'bill.generate': 'बिल बनाएँ', 'bill.totalLitres': 'कुल लीटर', 'bill.amountDue': 'देय राशि', 'bill.previous': 'पिछला बकाया', 'bill.adjustments': 'समायोजन', 'bill.payments': 'प्राप्त भुगतान', 'bill.payable': 'देय राशि', 'bill.finalise': 'बिल अंतिम करें', 'bill.share': 'बिल साझा करें', 'bill.statement': 'बिल प्रीव्यू', 'bill.empty': 'इस महीने कोई बिल नहीं है।',
      'set.subtitle': 'प्रोफ़ाइल, ভাষা, सिंक और बैकअप।', 'set.profile': 'व्यवसाय प्रोफ़ाइल', 'set.prefs': 'बिल सेटिंग्स', 'set.sync': 'सिंक और बैकअप', 'set.outbox': 'सिंक की प्रतीक्षा', 'set.lastSync': 'अंतिम सिंक', 'set.syncNow': 'अभी सिंक करें', 'set.offline': 'ऑफ़लाइन दिखाएँ', 'set.exportJson': 'JSON बैकअप', 'set.exportCsv': 'ग्राहक CSV', 'set.reset': 'डेमो डेटा रीसेट',
      'sheet.customerDetails': 'ग्राहक विवरण', 'sheet.editCustomer': 'ग्राहक संपादित', 'sheet.addCustomer': 'नया ग्राहक', 'sheet.pause': 'डिलीवरी रोकें', 'sheet.payment': 'भुगतान दर्ज करें', 'sheet.sync': 'सिंक स्थिति', 'sheet.day': 'दिन संपादित करें', 'sheet.statement': 'मासिक बिल', 'sheet.bill': 'बिल विवरण', 'sheet.extra': 'अतिरिक्त डिलीवरी',
      'stmt.title': 'मासिक बिल', 'stmt.period': 'बिल महीना', 'stmt.customer': 'ग्राहक', 'stmt.deliveredDays': 'पहुँचाए गए दिन', 'stmt.skippedDays': 'छोड़े गए दिन', 'stmt.pausedDays': 'रोके गए दिन', 'stmt.extraDays': 'अतिरिक्त डिलीवरी', 'stmt.payNow': 'भुगतान के लिए स्कैन करें', 'stmt.upi': 'UPI ID', 'stmt.informational': 'सूचनात्मक बिल — कर चालान नहीं।',
      'msg.marked': 'डिलीवरी फ़ोन में सहेजी गई।', 'msg.future': 'भविष्य की तारीख चिह्नित नहीं कर सकते।', 'msg.saved': 'फ़ोन में सहेजा गया।', 'msg.synced': 'सभी बदलाव सिंक हो गए।', 'msg.offline': 'ऑफ़लाइन — फ़ोन में सहेजा गया।', 'msg.finalised': 'बिल अंतिम और लॉक है।', 'msg.locked': 'बिल लॉक है। अगले बिल में समायोजन जोड़ा गया।', 'msg.payment': 'भुगतान दर्ज हुआ।', 'msg.pause': 'रोकना सहेजा गया।', 'msg.exported': 'फ़ाइल डाउनलोड हुई।', 'msg.invalidQty': 'मात्रा 0.25 लीटर के गुणक में दें।',
      'week.0': 'रवि', 'week.1': 'सोम', 'week.2': 'मंग', 'week.3': 'बुध', 'week.4': 'गुरु', 'week.5': 'शुक्र', 'week.6': 'शनि'
    },
    gu: {
      'app.tag': 'તમારા દૂધના રેકોર્ડ, તમારા ખિસ્સામાં',
      'tab.today': 'આજે', 'tab.customers': 'ગ્રાહકો', 'tab.billing': 'બિલ', 'tab.settings': 'સેટિંગ્સ',
      'eyebrow.daily': 'દૈનિક ડિલિવરી', 'eyebrow.people': 'ગ્રાહક યાદી', 'eyebrow.money': 'માસિક હિસાબ', 'eyebrow.config': 'વ્યવસાય સેટિંગ્સ',
      'sync.synced': 'સિંક થયું', 'sync.pending': 'સિંક થઈ રહ્યું…', 'sync.offline': 'ઑફલાઇન. ફોનમાં સાચવ્યું.', 'sync.attention': 'ધ્યાન જરૂરી',
      'status.delivered': 'પહોંચાડ્યું', 'status.skipped': 'છોડ્યું', 'status.paused': 'અટકાવ્યું', 'status.extra': 'વધારાનું', 'status.planned': 'નિર્ધારિત', 'status.pending': 'ચિહ્નિત નથી', 'status.draft': 'ડ્રાફ્ટ', 'status.finalised': 'અંતિમ',
      'common.add': 'ઉમેરો', 'common.save': 'સાચવો', 'common.cancel': 'રદ કરો', 'common.close': 'બંધ કરો', 'common.edit': 'સંપાદિત', 'common.view': 'જુઓ', 'common.search': 'શોધો', 'common.name': 'નામ', 'common.mobile': 'મોબાઇલ', 'common.address': 'સરનામું', 'common.date': 'તારીખ', 'common.amount': 'રકમ', 'common.mode': 'રીત', 'common.all': 'બધા', 'common.active': 'સક્રિય', 'common.archived': 'સંગ્રહિત', 'common.today': 'આજે',
      'today.subtitle': 'એક ટેપ, દરેક ગ્રાહક. બધું ઑફલાઇન સાચવાય.', 'today.markRest': 'બાકી બધા પહોંચાડ્યું', 'today.addExtra': 'વધારાનું', 'today.delivered': 'પહોંચાડ્યું', 'today.notMarked': 'ચિહ્નિત નથી', 'today.litres': 'આજના લિટર', 'today.extras': 'વધારાની ડિલિવરી', 'today.future': 'ભાવિ તારીખ',
      'cust.subtitle': 'નામ, માત્રા, દર અને બાકી એક જ જગ્યાએ.', 'cust.add': 'ગ્રાહક ઉમેરો', 'cust.search': 'નામ કે મોબાઇલ શોધો', 'cust.defaultQty': 'ડિફોલ્ટ માત્રા', 'cust.rate': 'દર', 'cust.outstanding': 'બાકી', 'cust.calendar': 'કેલેન્ડર', 'cust.bills': 'બિલ', 'cust.payments': 'ચુકવણી', 'cust.pause': 'અટકાવો', 'cust.payment': 'ચુકવણી નોંધો', 'cust.generateBill': 'બિલ બનાવો',
      'form.defaultQty': 'રોજની માત્રા (લિટર)', 'form.rate': 'પ્રતિ લિટર દર (₹)', 'form.effectiveFrom': 'અસરકારક તારીખ', 'form.rounding': 'ગોળ', 'form.showQr': 'બિલ પર UPI QR બતાવો', 'form.startDate': 'શરૂઆત તારીખ', 'form.endDate': 'અંતિમ તારીખ', 'form.customers': 'ગ્રાહકો', 'form.businessName': 'વ્યવસાયનું નામ', 'form.upiId': 'UPI ID', 'form.language': 'ભાષા', 'form.light': 'હલકો', 'form.dark': 'ઘેરો',
      'bill.subtitle': 'માસિક બિલ બનાવો, જુઓ અને અંતિમ કરો.', 'bill.generateAll': 'બધા બિલ બનાવો', 'bill.generate': 'બિલ બનાવો', 'bill.totalLitres': 'કુલ લિટર', 'bill.amountDue': 'દેવું', 'bill.previous': 'પાછલી બાકી', 'bill.adjustments': 'ગોઠવણ', 'bill.payments': 'મળેલી ચુકવણી', 'bill.payable': 'ચુકવવાપાત્ર', 'bill.finalise': 'બિલ અંતિમ કરો', 'bill.share': 'બિલ શેર કરો', 'bill.statement': 'બિલ પ્રીવ્યૂ', 'bill.empty': 'આ મહિને કોઈ બિલ નથી.',
      'set.subtitle': 'પ્રોફાઇલ, ભાષા, સિંક અને બેકઅપ.', 'set.profile': 'વ્યવસાય પ્રોફાઇલ', 'set.prefs': 'બિલ સેટિંગ્સ', 'set.sync': 'સિંક અને બેકઅપ', 'set.outbox': 'સિંકની રાહમાં', 'set.lastSync': 'છેલ્લું સિંક', 'set.syncNow': 'હવે સિંક', 'set.offline': 'ઑફલાઇન બતાવો', 'set.exportJson': 'JSON બેકઅપ', 'set.exportCsv': 'ગ્રાહક CSV', 'set.reset': 'ડેમો ડેટા રીસેટ',
      'sheet.customerDetails': 'ગ્રાહક વિગત', 'sheet.editCustomer': 'ગ્રાહક સંપાદિત', 'sheet.addCustomer': 'નવો ગ્રાહક', 'sheet.pause': 'ડિલિવરી અટકાવો', 'sheet.payment': 'ચુકવણી નોંધો', 'sheet.sync': 'સિંક સ્થિતિ', 'sheet.day': 'દિવલ સંપાદિત', 'sheet.statement': 'માસિક બિલ', 'sheet.bill': 'બિલ વિગત', 'sheet.extra': 'વધારાની ડિલિવરી',
      'stmt.title': 'માસિક બિલ', 'stmt.period': 'બિલ મહિનો', 'stmt.customer': 'ગ્રાહક', 'stmt.deliveredDays': 'પહોંચાડેલા દિવસ', 'stmt.skippedDays': 'છોડેલા દિવસ', 'stmt.pausedDays': 'અટકાવેલા દિવસ', 'stmt.extraDays': 'વધારાની ડિલિવરી', 'stmt.payNow': 'ચુકવણી માટે સ્કેન', 'stmt.upi': 'UPI ID', 'stmt.informational': 'માહિતીપરક બિલ — કર ચલણ નહીં.',
      'msg.marked': 'ડિલિવરી ફોનમાં સાચવી.', 'msg.future': 'ભાવિ તારીખ ચિહ્નિત કરી શકાય નહીં.', 'msg.saved': 'ફોનમાં સાચવ્યું.', 'msg.synced': 'બધા ફેરફાર સિંક થયા.', 'msg.offline': 'ઑફલાઇન — ફોનમાં સાચવ્યું.', 'msg.finalised': 'બિલ અંતિમ અને લૉક.', 'msg.locked': 'બિલ લૉક છે. આગલા બિલમાં ગોઠવણ ઉમેરી.', 'msg.payment': 'ચુકવણી નોંધાઈ.', 'msg.pause': 'અટકાવું સાચવ્યું.', 'msg.exported': 'ફાઇલ ડાઉનલોડ થઈ.', 'msg.invalidQty': 'માત્રા 0.25 લિટરના ગુણકમાં આપો.',
      'week.0': 'રવિ', 'week.1': 'સોમ', 'week.2': 'મંગળ', 'week.3': 'બુધ', 'week.4': 'ગુરુ', 'week.5': 'શુક્ર', 'week.6': 'શનિ'
    }
  };

  function t(key, vars) {
    var lang = (S && S.vendor && S.vendor.language) || 'en';
    var str = (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
    if (vars) Object.keys(vars).forEach(function (k) {
      str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k]));
    });
    return str;
  }

  var EXTRA_I18N = {
    en: { 'form.nameEn': 'Name (English)', 'form.namePreview': 'Name preview', 'form.nameHi': 'Name in Hindi (optional)', 'form.nameGu': 'Name in Gujarati (optional)', 'bill.whatsapp': 'Share on WhatsApp', 'msg.noMobile': 'No mobile number saved for this customer.' },
    hi: { 'form.nameEn': 'नाम (अंग्रेज़ी)', 'form.namePreview': 'नाम पूर्वावलोकन', 'form.nameHi': 'नाम (हिंदी)', 'form.nameGu': 'नाम (गुजराती)', 'bill.whatsapp': 'WhatsApp पर भेजें', 'msg.noMobile': 'इस ग्राहक का मोबाइल नंबर सहेजा नहीं है।' },
    gu: { 'form.nameEn': 'નામ (અંગ્રેજી)', 'form.namePreview': 'નામ પૂર્વદર્શન', 'form.nameHi': 'નામ (હિન્દી)', 'form.nameGu': 'નામ (ગુજરાતી)', 'bill.whatsapp': 'WhatsApp પર મોકલો', 'msg.noMobile': 'આ ગ્રાહકનો મોબાઇલ નંબર સાચવેલ નથી.' }
  };
  Object.keys(EXTRA_I18N).forEach(function(l){ Object.keys(EXTRA_I18N[l]).forEach(function(k){ I18N[l][k] = EXTRA_I18N[l][k]; }); });

  var NAME_I18N = {
    'Asha Patel':    { hi: 'आशा पटेल',     gu: 'આશા પટેલ' },
    'Meena Shah':    { hi: 'मीना शाह',     gu: 'મીના શાહ' },
    'Ravi Joshi':    { hi: 'रवि जोशी',     gu: 'રવિ જોશી' },
    'Kavita Desai':  { hi: 'कविता देसाई',  gu: 'કવિતા દેસાઈ' },
    'Nisha Trivedi': { hi: 'निशा त्रिवेदी', gu: 'નિશા ત્રિવેદી' },
    'Hasmukh Parekh':{ hi: 'हसमुख पारेख',  gu: 'હસમુખ પારેખ' }
  };
  function displayName(c) {
    if (!c) return '';
    var lang = (S && S.vendor && S.vendor.language) || 'en';
    var loc = NAME_I18N[c.name] || {};
    if (lang === 'hi') return c.nameHi || loc.hi || c.name || '';
    if (lang === 'gu') return c.nameGu || loc.gu || c.name || '';
    return c.name || '';
  }
  function ensureNameI18n(c) {
    if (!c || !c.name) return c;
    var loc = NAME_I18N[c.name];
    if (loc) { if (!c.nameHi) c.nameHi = loc.hi; if (!c.nameGu) c.nameGu = loc.gu; }
    return c;
  }

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function escapeHtml(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function icon(name, cls) {
    return '<span class="material-symbols-outlined ' + (cls || '') + '" aria-hidden="true">' + name + '</span>';
  }
  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  }
  function round2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function isoDate(d) {
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }
  function parseDate(s) {
    var p = String(s).split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }
  function addDays(s, n) { var d = parseDate(s); d.setDate(d.getDate() + n); return isoDate(d); }
  function monthKey(s) { return String(s).slice(0, 7); }
  function addMonths(key, n) {
    var p = key.split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1 + n, 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }
  function monthStart(key) { return key + '-01'; }
  function monthEnd(key) {
    var p = key.split('-');
    var d = new Date(Number(p[0]), Number(p[1]), 0);
    return isoDate(d);
  }
  function daysInMonth(key) { return parseDate(monthEnd(key)).getDate(); }
  function formatDate(s, withYear) {
    var lang = (S && S.vendor && S.vendor.language) || 'en';
    var locale = lang === 'hi' ? 'hi-IN' : lang === 'gu' ? 'gu-IN' : 'en-IN';
    try {
      return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: withYear === false ? undefined : 'numeric' }).format(parseDate(s));
    } catch (e) { return s; }
  }
  function formatMonth(key) {
    var lang = (S && S.vendor && S.vendor.language) || 'en';
    var locale = lang === 'hi' ? 'hi-IN' : lang === 'gu' ? 'gu-IN' : 'en-IN';
    try { return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(parseDate(monthStart(key))); }
    catch (e) { return key; }
  }
  function money(n) {
    try { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(round2(n)); }
    catch (e) { return '₹' + round2(n).toFixed(2); }
  }
  function litres(n) { return (round2(n) % 1 === 0 ? round2(n).toFixed(0) : round2(n).toFixed(2)) + ' L'; }
  function initials(name) {
    return String(name || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase();
  }
  function hash(str) {
    var h = 0;
    for (var i = 0; i < String(str).length; i++) { h = ((h << 5) - h + String(str).charCodeAt(i)) | 0; }
    return Math.abs(h);
  }
  function shortId(id) { return String(id || '').replace(/-/g, '').slice(-6).toUpperCase(); }
  function isFuture(date) { return date > isoDate(new Date()); }
  function activeCustomers() {
    return S.customers.filter(function (c) { return !c.isArchived; }).sort(function (a, b) { return (a.routeOrder || 0) - (b.routeOrder || 0) || displayName(a).localeCompare(displayName(b)); });
  }
  function customerById(id) { return S.customers.find(function (c) { return c.id === id; }); }
  function billById(id) { return S.bills.find(function (b) { return b.id === id; }); }

  function seedState() {
    var today = isoDate(new Date());
    var vendorId = uid();
    var seed = {
      meta: { version: 1, vendorId: vendorId, deviceId: uid(), timezone: 'Asia/Kolkata' },
      vendor: { id: vendorId, name: 'Ketan Patel', businessName: 'Patel Dudh Seva', mobile: '+91 98250 12345', address: 'Sphere, Gujarat', upiId: 'patel@upi', language: 'en', footer: 'Thank you for your trust.' },
      settings: { theme: 'light', rounding: 'nearest_rupee', showUpiQr: true, offlineSimulated: false },
      customers: [], rateCards: [], pauses: [], deliveryEntries: [], bills: [], payments: [], adjustments: [], outbox: [], conflicts: [], auditLogs: [], lastSyncAt: null, cursor: 0
    };
    var names = ['Asha Patel', 'Meena Shah', 'Ravi Joshi', 'Kavita Desai', 'Nisha Trivedi', 'Hasmukh Parekh'];
    var qtys = [1, 1.5, 2, 1.25, 0.75, 2.5];
    var prevMonth = addMonths(monthKey(today), -1);
    names.forEach(function (name, i) {
      var c = {
        id: uid(), vendorId: vendorId, name: name, nameHi: (NAME_I18N[name]||{}).hi, nameGu: (NAME_I18N[name]||{}).gu,
        mobile: '+91 98' + String(250 + i) + ' ' + String(10000 + i * 1111),
        address: ['Gandhi Nagar', 'Nehru Nagar', 'Old City', 'Sector 4', 'Station Road', 'Vidyanagar'][i],
        defaultQty: qtys[i], rounding: 'inherit', showUpiQr: true,
        routeOrder: i + 1, isArchived: false, version: 1,
        weeklySchedule: { 0: qtys[i] + 0.25, 3: qtys[i] + 0.5 },
        startDate: addDays(today, -70),
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
      };
      seed.customers.push(c);
      seed.rateCards.push({ id: uid(), vendorId: vendorId, customerId: c.id, rate: i === 4 ? 32 : 30, effectiveFrom: addDays(today, -70), createdAt: new Date().toISOString() });
      if (i === 2) seed.rateCards.push({ id: uid(), vendorId: vendorId, customerId: c.id, rate: 32, effectiveFrom: monthStart(prevMonth), createdAt: new Date().toISOString() });
    });
    var c3 = seed.customers[3], c1 = seed.customers[1];
    seed.pauses.push({ id: uid(), customerIds: [c3.id], startDate: monthStart(prevMonth) === monthStart(today) ? addDays(today, -20) : monthStart(prevMonth) + '-10', endDate: monthStart(prevMonth) === monthStart(today) ? addDays(today, -17) : monthStart(prevMonth) + '-13', cancelledAt: null, note: 'Family holiday' });
    seed.pauses.push({ id: uid(), customerIds: [c1.id], startDate: today, endDate: addDays(today, 3), cancelledAt: null, note: 'Travelling' });

    function scheduledQty(c, date) {
      var wk = c.weeklySchedule && c.weeklySchedule[parseDate(date).getDay()];
      return round2(wk || c.defaultQty);
    }
    function paused(c, date) {
      return seed.pauses.some(function (p) { return !p.cancelledAt && p.customerIds.indexOf(c.id) >= 0 && date >= p.startDate && date <= p.endDate; });
    }
    for (var d = -24; d <= -1; d++) {
      var date = addDays(today, d);
      seed.customers.forEach(function (c) {
        if (paused(c, date)) {
          seed.deliveryEntries.push(newEntry(seed, c.id, date, 'paused', 0, false, ''));
        } else if (hash(date + c.id) % 13 === 0) {
          seed.deliveryEntries.push(newEntry(seed, c.id, date, 'skipped', 0, false, ''));
        } else {
          seed.deliveryEntries.push(newEntry(seed, c.id, date, 'delivered', scheduledQty(c, date), false, ''));
          if (hash('x' + date + c.id) % 23 === 0) seed.deliveryEntries.push(newEntry(seed, c.id, date, 'delivered', 0.5, true, 'Extra milk'));
        }
      });
    }
    seed.deliveryEntries.push(newEntry(seed, seed.customers[0].id, today, 'delivered', seed.customers[0].defaultQty, false, ''));
    seed.deliveryEntries.push(newEntry(seed, seed.customers[1].id, today, 'skipped', 0, false, ''));
    seed.deliveryEntries.push(newEntry(seed, seed.customers[2].id, today, 'delivered', seed.customers[2].defaultQty + 0.25, false, ''));

    seed.payments.push({ id: uid(), vendorId: vendorId, customerId: seed.customers[0].id, billId: null, amount: 500, mode: 'upi', paidOn: monthStart(prevMonth) === monthStart(today) ? addDays(today, -5) : prevMonth + '-05', reference: 'UPI123456', createdAt: new Date().toISOString() });
    seed.payments.push({ id: uid(), vendorId: vendorId, customerId: seed.customers[1].id, billId: null, amount: 300, mode: 'cash', paidOn: monthStart(prevMonth) === monthStart(today) ? addDays(today, -4) : prevMonth + '-06', reference: '', createdAt: new Date().toISOString() });
    if (monthStart(prevMonth) !== monthStart(today)) {
      seed.payments.push({ id: uid(), vendorId: vendorId, customerId: seed.customers[2].id, billId: null, amount: 250, mode: 'upi', paidOn: monthStart(today) + '-03', reference: 'UPI987654', createdAt: new Date().toISOString() });
    }

    S = seed;
    var n = generateBills(prevMonth, null, true);
    S.bills.filter(function (b) { return b.periodStart === monthStart(prevMonth); }).slice(0, 2).forEach(function (b) { finaliseBill(b.id, true); });
    generateBills(monthKey(today), null, true);
    S.outbox = [];
    S.auditLogs = [];
    S.lastSyncAt = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(S));
    return S;
  }

  function newEntry(state, customerId, date, status, qty, isExtra, note) {
    return {
      id: uid(), vendorId: state.meta.vendorId, customerId: customerId, deliveryDate: date,
      status: status, qty: round2(qty), isExtra: !!isExtra, note: note || '', source: 'manual',
      version: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.meta) {
          parsed.settings = parsed.settings || {};
          ['customers', 'rateCards', 'pauses', 'deliveryEntries', 'bills', 'payments', 'adjustments', 'outbox', 'conflicts', 'auditLogs'].forEach(function (k) { parsed[k] = parsed[k] || []; });
          parsed.vendor = parsed.vendor || { name: 'Vendor', businessName: '', upiId: '', language: 'en' };
          parsed.customers.forEach(function (c) {
            ensureNameI18n(c);
            if (!c.startDate) {
              var cards = parsed.rateCards.filter(function (r) { return r.customerId === c.id; }).sort(function (a, b) { return a.effectiveFrom.localeCompare(b.effectiveFrom); });
              c.startDate = cards.length ? cards[0].effectiveFrom : addDays(isoDate(new Date()), -70);
            }
          });
          return parsed;
        }
      }
    } catch (e) { console.warn('Smart Milk: could not read saved state', e); }
    return seedState();
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(S)); }
    catch (e) { console.warn('Smart Milk: could not save state', e); }
  }

  function syncState() {
    if (S.settings.offlineSimulated || (typeof navigator !== 'undefined' && navigator.onLine === false)) return { state: 'offline', text: t('sync.offline'), icon: 'cloud_off' };
    if (S.conflicts.length > 0) return { state: 'attention', text: t('sync.attention'), icon: 'info' };
    if (S.outbox.length > 0) return { state: 'pending', text: t('sync.pending') + ' (' + S.outbox.length + ')', icon: 'sync' };
    return { state: 'synced', text: t('sync.synced'), icon: 'check_circle' };
  }

  function queueChange(entity, entityId, op, payload) {
    S.outbox.push({ id: uid(), entity: entity, entityId: entityId, op: op, payload: payload, createdAt: new Date().toISOString(), attempts: 0 });
    saveState();
    updateSyncUI();
    scheduleSync();
  }

  function scheduleSync() {
    if (S.settings.offlineSimulated) { updateSyncUI(); return; }
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(function () { syncNow(true); }, 900);
  }

  function syncNow(silent) {
    if (syncTimer) { clearTimeout(syncTimer); syncTimer = null; }
    if (S.settings.offlineSimulated || (typeof navigator !== 'undefined' && navigator.onLine === false)) { updateSyncUI(); if (!silent) toast(t('msg.offline'), 'warn'); return; }
    if (!S.outbox.length) { S.lastSyncAt = new Date().toISOString(); saveState(); updateSyncUI(); if (!silent) toast(t('msg.alreadySynced')); return; }
    S.outbox = [];
    S.lastSyncAt = new Date().toISOString();
    saveState();
    updateSyncUI();
    if (!silent) toast(t('msg.synced'), 'ok');
  }

  function updateSyncUI() {
    var s = syncState();
    ['syncPill', 'syncPillSide'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.className = (id === 'syncPillSide' ? 'sync-pill sync-pill-side' : 'sync-pill') + ' is-' + s.state;
      var ico = el.querySelector('.sync-ico');
      var txt = el.querySelector('.sync-text');
      if (ico) ico.textContent = s.icon;
      if (txt) txt.textContent = s.text;
    });
  }

  function logAudit(action, entity, entityId, before, after) {
    S.auditLogs.unshift({ id: uid(), action: action, entity: entity, entityId: entityId, before: before || null, after: after || null, at: new Date().toISOString() });
    S.auditLogs = S.auditLogs.slice(0, 200);
  }

  /* ---- domain: schedule / rates / pauses ---- */
  function activePauseFor(customerId, date) {
    return S.pauses.find(function (p) {
      return !p.cancelledAt && p.customerIds.indexOf(customerId) >= 0 && date >= p.startDate && date <= p.endDate;
    });
  }

  function rateFor(customerId, date) {
    var cards = S.rateCards.filter(function (r) { return r.customerId === customerId && r.effectiveFrom <= date; })
      .sort(function (a, b) { return b.effectiveFrom.localeCompare(a.effectiveFrom); });
    return cards.length ? num(cards[0].rate) : 0;
  }

  function scheduledQtyFor(customer, date) {
    var weekday = parseDate(date).getDay();
    if (customer.weeklySchedule && customer.weeklySchedule[weekday] !== undefined && customer.weeklySchedule[weekday] !== null && customer.weeklySchedule[weekday] !== '') {
      return round2(num(customer.weeklySchedule[weekday]));
    }
    return round2(num(customer.defaultQty));
  }

  function regularEntry(customerId, date) {
    return S.deliveryEntries.find(function (e) { return e.customerId === customerId && e.deliveryDate === date && !e.isExtra; });
  }
  function extraEntries(customerId, date) {
    return S.deliveryEntries.filter(function (e) { return e.customerId === customerId && e.deliveryDate === date && e.isExtra; });
  }

  function resolveState(customer, date) {
    var reg = regularEntry(customer.id, date);
    var extras = extraEntries(customer.id, date);
    if (reg) return { status: reg.status, qty: round2(num(reg.qty)), entry: reg, extras: extras, source: 'record' };
    var pause = activePauseFor(customer.id, date);
    if (pause) return { status: 'paused', qty: 0, entry: null, extras: extras, source: 'pause', pause: pause };
    var status = isFuture(date) || date === isoDate(new Date()) ? 'planned' : 'delivered';
    return { status: status, qty: scheduledQtyFor(customer, date), entry: null, extras: extras, source: 'schedule' };
  }

  function upsertRegularEntry(customerId, date, status, qty, note) {
    if (isFuture(date) && status === 'delivered') { toast(t('msg.future'), 'warn'); return null; }
    var entry = regularEntry(customerId, date);
    if (entry) {
      var before = Object.assign({}, entry);
      var month = monthKey(date);
      var bill = S.bills.find(function (b) { return b.customerId === customerId && b.periodStart === monthStart(month) && b.status === 'finalised'; });
      if (bill) {
        var adj = addAdjustmentForEdit(customerId, date, before, { status: status, qty: round2(num(qty)) }, bill.id);
        if (adj) queueChange('adjustment', adj.id, 'upsert', adj);
        saveState();
        toast(t('msg.locked'), 'warn');
        render();
        return null;
      }
      entry.status = status;
      entry.qty = round2(num(qty));
      if (note !== undefined) entry.note = note;
      entry.version = (entry.version || 1) + 1;
      entry.updatedAt = new Date().toISOString();
      logAudit('update', 'delivery_entry', entry.id, before, Object.assign({}, entry));
      queueChange('delivery_entry', entry.id, 'upsert', entry);
      saveState();
      return entry;
    }
    entry = newEntry(S, customerId, date, status, qty, false, note || '');
    S.deliveryEntries.push(entry);
    logAudit('create', 'delivery_entry', entry.id, null, Object.assign({}, entry));
    queueChange('delivery_entry', entry.id, 'upsert', entry);
    saveState();
    return entry;
  }

  function addExtraDelivery(customerId, date, qty, note) {
    if (isFuture(date)) { toast(t('msg.future'), 'warn'); return null; }
    var month = monthKey(date);
    var bill = S.bills.find(function (b) { return b.customerId === customerId && b.periodStart === monthStart(month) && b.status === 'finalised'; });
    var e = newEntry(S, customerId, date, 'delivered', round2(num(qty)), true, note || '');
    S.deliveryEntries.push(e);
    logAudit('create', 'delivery_entry', e.id, null, Object.assign({}, e));
    queueChange('delivery_entry', e.id, 'upsert', e);
    if (bill) {
      S.adjustments.push({ id: uid(), vendorId: S.meta.vendorId, customerId: customerId, billId: bill.id, month: month, amount: round2(qty * rateFor(customerId, date)), reason: 'Extra delivery on ' + date + ' after finalisation (' + qty + ' L)', createdAt: new Date().toISOString() });
      toast(t('msg.locked'), 'warn');
    }
    saveState();
    return e;
  }

  function removeExtra(entryId) {
    var idx = S.deliveryEntries.findIndex(function (e) { return e.id === entryId && e.isExtra; });
    if (idx < 0) return;
    var entry = S.deliveryEntries[idx];
    var month = monthKey(entry.deliveryDate);
    var bill = S.bills.find(function (b) { return b.customerId === entry.customerId && b.periodStart === monthStart(month) && b.status === 'finalised'; });
    if (bill) { toast(t('msg.locked'), 'warn'); return; }
    S.deliveryEntries.splice(idx, 1);
    logAudit('delete', 'delivery_entry', entryId, entry, null);
    queueChange('delivery_entry', entryId, 'delete', { id: entryId });
    saveState();
  }

  function addAdjustmentForEdit(customerId, date, before, after, billId) {
    var beforeAmt = before.status === 'delivered' ? round2(num(before.qty) * rateFor(customerId, date)) : 0;
    var afterAmt = after.status === 'delivered' ? round2(num(after.qty) * rateFor(customerId, date)) : 0;
    var diff = round2(afterAmt - beforeAmt);
    if (diff === 0 && before.status === after.status) return null;
    var adj = { id: uid(), vendorId: S.meta.vendorId, customerId: customerId, billId: billId, month: monthKey(date), targetMonth: addMonths(monthKey(date), 1), amount: diff, reason: 'Correction for ' + date + ' (' + before.status + ' ' + before.qty + 'L -> ' + after.status + ' ' + after.qty + 'L)', createdAt: new Date().toISOString(), appliedToBillId: null };
    S.adjustments.push(adj);
    logAudit('create', 'adjustment', adj.id, null, adj);
    return adj;
  }
  /* ---- billing ---- */
  function monthBills(month) { return S.bills.filter(function (b) { return b.periodStart === monthStart(month); }); }
  function customerBills(customerId) { return S.bills.filter(function (b) { return b.customerId === customerId; }).sort(function (a,b){ return b.periodStart.localeCompare(a.periodStart); }); }
  function billPayments(billId) { return S.payments.filter(function (p) { return p.billId === billId; }); }
  function paymentsInPeriod(customerId, start, end) {
    return S.payments.filter(function (p) { return p.customerId === customerId && p.paidOn >= start && p.paidOn <= end; });
  }
  function customerPayments(customerId) { return S.payments.filter(function (p) { return p.customerId === customerId; }).sort(function(a,b){ return b.paidOn.localeCompare(a.paidOn); }); }

  function computeBill(customer, month) {
    var start = monthStart(month);
    var end = monthEnd(month);
    var lines = [];
    var totalQty = 0;
    var amountDue = 0;
    for (var day = 1; day <= daysInMonth(month); day++) {
      var date = month + '-' + String(day).padStart(2, '0');
      if (customer.startDate && date < customer.startDate) continue;
      if (customer.endDate && date > customer.endDate) continue;
      var st = resolveState(customer, date);
      var rate = rateFor(customer.id, date);
      if (st.status === 'delivered' && st.qty > 0) {
        var amt = round2(st.qty * rate);
        lines.push({ date: date, kind: 'regular', qty: st.qty, rate: rate, amount: amt });
        totalQty = round2(totalQty + st.qty);
        amountDue = round2(amountDue + amt);
      }
      (st.extras || []).forEach(function (ex) {
        var exAmt = round2(num(ex.qty) * rate);
        lines.push({ date: date, kind: 'extra', qty: round2(num(ex.qty)), rate: rate, amount: exAmt, note: ex.note || '' });
        totalQty = round2(totalQty + num(ex.qty));
        amountDue = round2(amountDue + exAmt);
      });
    }
    // previous balance: last finalised bill's payable minus payments allocated after it? simpler: sum of all finalised payable - all payments before/including? 
    // Use FIFO by finalised bills.
    var prevBalance = outstandingBefore(customer.id, start);
    var monthAdj = S.adjustments.filter(function (a) { return a.customerId === customer.id && a.month === month && !a.appliedToBillId; })
      .reduce(function (s,a){ return round2(s + num(a.amount)); }, 0);
    // also include adjustments targeted at this month's bill? (created when editing finalised previous month)
    var targetedAdj = S.adjustments.filter(function (a) { return a.customerId === customer.id && a.targetMonth === month; })
      .reduce(function (s,a){ return round2(s + num(a.amount)); }, 0);
    var adjustments = round2(monthAdj + targetedAdj);
    // payments in period that are not linked to another bill
    var periodPayments = paymentsInPeriod(customer.id, start, end).reduce(function(s,p){ return round2(s + num(p.amount)); }, 0);
    var payable = round2(amountDue + prevBalance + adjustments - periodPayments);
    var roundingDiff = 0;
    var roundingMode = customer.rounding === 'nearest_rupee' || (customer.rounding === 'inherit' && S.settings.rounding === 'nearest_rupee') ? 'nearest_rupee' : 'none';
    if (roundingMode === 'nearest_rupee') {
      var rounded = Math.round(payable);
      roundingDiff = round2(rounded - payable);
      payable = rounded;
    }
    return {
      customerId: customer.id, vendorId: S.meta.vendorId,
      periodStart: start, periodEnd: end, month: month,
      totalQty: round2(totalQty), amountDue: round2(amountDue),
      previousBalance: round2(prevBalance), adjustments: adjustments,
      paymentsInPeriod: round2(periodPayments), roundingDiff: roundingDiff,
      amountPayable: round2(payable), lines: lines
    };
  }

  function outstandingBefore(customerId, beforeDate) {
    // All finalised bills for customer with periodStart < beforeDate: payable - payments allocated to them (by paidOn <= bill end? simplified)
    // Simpler robust model: sum(finalised bill amountDue+adjustments+rounding+previous carry logic) is tricky to recurse.
    // Use: total amountDue of all finalised bills before month + previous balance of earliest? Easier: compute from ledger.
    var bills = S.bills.filter(function (b) { return b.customerId === customerId && b.status === 'finalised' && b.periodEnd < beforeDate; })
      .sort(function(a,b){ return a.periodStart.localeCompare(b.periodStart); });
    // compute running balance
    var balance = 0;
    // include any non-finalised void? no.
    // Start from earliest finalised bill's previousBalance as base? No, store snapshot.
    // Better: total due from all finalised bills ever (before this month) minus all payments ever up to end of previous month.
    var totalDue = 0;
    S.bills.filter(function (b) { return b.customerId === customerId && b.status === 'finalised' && b.periodStart < beforeDate; }).forEach(function (b) {
      totalDue = round2(totalDue + num(b.amountDue) + num(b.adjustments) + num(b.roundingDiff));
    });
    // include previous balance carried into the first finalised bill? That would double count. 
    // Correct approach: take last finalised bill before this period; outstanding = that bill.amountPayable - payments made after that bill period that were allocated to it? 
    // Simpler deterministic model for MVP:
    // balance = sum(amountDue+adjustments+roundingDiff for finalised bills before period) - sum(payments with paidOn < beforeDate OR allocated to those bills)
    // but need to not double-subtract period payments. 
    // MVP approach:
    var prevFinalised = S.bills.filter(function (b) { return b.customerId === customerId && b.status === 'finalised' && b.periodEnd < beforeDate; })
      .sort(function(a,b){ return b.periodStart.localeCompare(a.periodStart); })[0];
    if (!prevFinalised) {
      // also account for payments made before this month with no bill
      var earlyPays = S.payments.filter(function(p){ return p.customerId === customerId && p.paidOn < beforeDate; }).reduce(function(s,p){ return round2(s + num(p.amount)); },0);
      return round2(-earlyPays);
    }
    // outstanding after prevFinalised = prevFinalised.amountPayable - payments made after prevFinalised.periodEnd up to beforeDate-1 that aren't for this period
    var paysAfter = S.payments.filter(function(p){ return p.customerId === customerId && p.paidOn > prevFinalised.periodEnd && p.paidOn < beforeDate; }).reduce(function(s,p){ return round2(s + num(p.amount)); },0);
    return round2(num(prevFinalised.amountPayable) - paysAfter);
  }

  function customerOutstanding(customerId) {
    var finalised = S.bills.filter(function(b){ return b.customerId === customerId && b.status === 'finalised'; })
      .sort(function(a,b){ return a.periodStart.localeCompare(b.periodStart); });
    var latest = finalised[finalised.length - 1];
    var base = latest ? num(latest.amountPayable) : 0;
    var after = latest ? S.payments.filter(function(p){ return p.customerId === customerId && p.paidOn > latest.periodEnd; }).reduce(function(s,p){ return round2(s + num(p.amount)); }, 0) : S.payments.filter(function(p){ return p.customerId === customerId; }).reduce(function(s,p){ return round2(s + num(p.amount)); }, 0);
    var pendingAdj = S.adjustments.filter(function(a){ return a.customerId === customerId && !a.appliedToBillId; }).reduce(function(s,a){ return round2(s + num(a.amount)); }, 0);
    return round2(base - after + pendingAdj);
  }
  function generateBills(month, customerIds, silent) {
    var targets = (customerIds && customerIds.length ? customerIds : activeCustomers().map(function(c){return c.id;}));
    var count = 0;
    targets.forEach(function (cid) {
      var customer = customerById(cid);
      if (!customer) return;
      var existing = S.bills.find(function(b){ return b.customerId === cid && b.periodStart === monthStart(month) && b.status !== 'void'; });
      var calc = computeBill(customer, month);
      if (existing) {
        if (existing.status === 'finalised') return; // locked
        existing.totalQty = calc.totalQty; existing.amountDue = calc.amountDue; existing.previousBalance = calc.previousBalance;
        existing.adjustments = calc.adjustments; existing.paymentsInPeriod = calc.paymentsInPeriod; existing.roundingDiff = calc.roundingDiff;
        existing.amountPayable = calc.amountPayable; existing.lines = calc.lines; existing.updatedAt = new Date().toISOString();
        queueChange('bill', existing.id, 'upsert', existing);
      } else {
        var bill = {
          id: uid(), vendorId: S.meta.vendorId, customerId: cid,
          periodStart: calc.periodStart, periodEnd: calc.periodEnd,
          totalQty: calc.totalQty, amountDue: calc.amountDue, previousBalance: calc.previousBalance,
          adjustments: calc.adjustments, paymentsInPeriod: calc.paymentsInPeriod, roundingDiff: calc.roundingDiff,
          amountPayable: calc.amountPayable, status: 'draft', lines: calc.lines,
          createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
        };
        S.bills.push(bill);
        queueChange('bill', bill.id, 'upsert', bill);
        count++;
      }
    });
    // mark adjustments as applied? keep simple: leave
    saveState();
    if (!silent) toast(t('msg.generated', { n: count }), 'ok');
    return count;
  }

  function finaliseBill(billId, silent) {
    var bill = billById(billId);
    if (!bill || bill.status === 'finalised') return;
    // refresh calc before finalising
    var customer = customerById(bill.customerId);
    if (customer) {
      var calc = computeBill(customer, monthKey(bill.periodStart));
      bill.totalQty = calc.totalQty; bill.amountDue = calc.amountDue; bill.previousBalance = calc.previousBalance;
      bill.adjustments = calc.adjustments; bill.paymentsInPeriod = calc.paymentsInPeriod; bill.roundingDiff = calc.roundingDiff;
      bill.amountPayable = calc.amountPayable; bill.lines = calc.lines;
    }
    bill.status = 'finalised';
    bill.finalisedAt = new Date().toISOString();
    bill.updatedAt = bill.finalisedAt;
    // apply pending adjustments to this bill
    S.adjustments.forEach(function(a){ if (a.customerId === bill.customerId && a.targetMonth === monthKey(bill.periodStart) && !a.appliedToBillId) a.appliedToBillId = bill.id; });
    logAudit('finalise', 'bill', bill.id, null, { status: 'finalised' });
    queueChange('bill', bill.id, 'upsert', bill);
    saveState();
    if (!silent) toast(t('msg.finalised'), 'ok');
  }

  function recordPayment(data) {
    var p = { id: uid(), vendorId: S.meta.vendorId, customerId: data.customerId, billId: data.billId || null, amount: round2(num(data.amount)), mode: data.mode || 'cash', paidOn: data.paidOn, reference: data.reference || '', createdAt: new Date().toISOString() };
    S.payments.push(p);
    logAudit('create', 'payment', p.id, null, p);
    queueChange('payment', p.id, 'upsert', p);
    // if bill is draft, refresh it
    if (p.billId) {
      var b = billById(p.billId);
      if (b && b.status === 'draft') { generateBills(monthKey(b.periodStart), [b.customerId], true); }
    } else {
      // refresh draft bills for customer in affected month
      var m = monthKey(p.paidOn);
      generateBills(m, [p.customerId], true);
    }
    saveState();
    toast(t('msg.payment'), 'ok');
    return p;
  }

  function deletePayment(id) {
    var idx = S.payments.findIndex(function(p){ return p.id === id; });
    if (idx < 0) return;
    var p = S.payments[idx];
    S.payments.splice(idx,1);
    logAudit('delete', 'payment', id, p, null);
    queueChange('payment', id, 'delete', { id: id });
    saveState();
  }

  function upsertCustomer(data, existingId) {
    if (existingId) {
      var c = customerById(existingId);
      if (!c) return null;
      var before = Object.assign({}, c);
      c.name = data.name; c.nameHi = data.nameHi || ''; c.nameGu = data.nameGu || ''; c.mobile = data.mobile || ''; c.address = data.address || '';
      c.defaultQty = round2(num(data.defaultQty)); c.showUpiQr = data.showUpiQr !== false;
      c.rounding = data.rounding || 'inherit';
      c.weeklySchedule = data.weeklySchedule || c.weeklySchedule || {};
      if (data.effectiveFrom && (!c.startDate || data.effectiveFrom < c.startDate)) c.startDate = data.effectiveFrom;
      c.updatedAt = new Date().toISOString();
      logAudit('update', 'customer', c.id, before, c);
      queueChange('customer', c.id, 'upsert', c);
      // rate card if changed
      var currentRate = rateFor(c.id, isoDate(new Date()));
      if (round2(num(data.rate)) !== round2(currentRate) && data.rate !== '' && data.rate !== null) {
        addRateCard(c.id, data.rate, data.effectiveFrom || isoDate(new Date()));
      }
      saveState();
      return c;
    }
    var cust = {
      id: uid(), vendorId: S.meta.vendorId, name: data.name, nameHi: data.nameHi || '', nameGu: data.nameGu || '', mobile: data.mobile || '', address: data.address || '',
      defaultQty: round2(num(data.defaultQty || 1)), rounding: data.rounding || 'inherit', showUpiQr: data.showUpiQr !== false,
      routeOrder: (S.customers.reduce(function(m,c){ return Math.max(m, c.routeOrder||0); },0) + 1),
      isArchived: false, version: 1, weeklySchedule: data.weeklySchedule || {},
      startDate: data.effectiveFrom || isoDate(new Date()),
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
    };
    S.customers.push(cust);
    logAudit('create', 'customer', cust.id, null, cust);
    queueChange('customer', cust.id, 'upsert', cust);
    addRateCard(cust.id, data.rate || 0, data.effectiveFrom || isoDate(new Date()));
    saveState();
    return cust;
  }

  function addRateCard(customerId, rate, effectiveFrom) {
    var existing = S.rateCards.find(function(r){ return r.customerId === customerId && r.effectiveFrom === effectiveFrom; });
    if (existing) { existing.rate = round2(num(rate)); queueChange('rate_card', existing.id, 'upsert', existing); saveState(); return existing; }
    var rc = { id: uid(), vendorId: S.meta.vendorId, customerId: customerId, rate: round2(num(rate)), effectiveFrom: effectiveFrom, createdAt: new Date().toISOString() };
    S.rateCards.push(rc);
    queueChange('rate_card', rc.id, 'upsert', rc);
    saveState();
    return rc;
  }

  function toggleArchive(customerId) {
    var c = customerById(customerId);
    if (!c) return;
    c.isArchived = !c.isArchived; c.updatedAt = new Date().toISOString();
    logAudit(c.isArchived ? 'archive' : 'restore', 'customer', c.id, null, { isArchived: c.isArchived });
    queueChange('customer', c.id, 'upsert', c);
    saveState();
  }

  function addPause(customerIds, startDate, endDate, note) {
    var p = { id: uid(), vendorId: S.meta.vendorId, customerIds: customerIds.slice(), startDate: startDate, endDate: endDate, cancelledAt: null, note: note || '', createdAt: new Date().toISOString() };
    S.pauses.push(p);
    logAudit('create', 'pause', p.id, null, p);
    queueChange('pause', p.id, 'upsert', p);
    saveState();
    return p;
  }

  function cancelPause(id) {
    var p = S.pauses.find(function(x){ return x.id === id; });
    if (!p) return;
    p.cancelledAt = new Date().toISOString();
    logAudit('update', 'pause', p.id, null, p);
    queueChange('pause', p.id, 'upsert', p);
    saveState();
  }
  /* ---- UI helpers ---- */
  function toast(msg, kind) {
    var host = $('#snackbarHost');
    var el = document.createElement('div');
    el.className = 'snackbar ' + (kind === 'warn' ? 'is-warn' : kind === 'ok' ? 'is-ok' : '');
    el.textContent = msg;
    host.appendChild(el);
    requestAnimationFrame(function(){ el.classList.add('is-show'); });
    setTimeout(function(){ el.classList.remove('is-show'); setTimeout(function(){ el.remove(); }, 200); }, 2600);
  }

  function openSheet(opts) {
    lastFocused = document.activeElement;
    $('#sheetEyebrow').textContent = opts.eyebrow || '';
    $('#sheetTitle').textContent = opts.title || '';
    $('#sheetSub').textContent = opts.sub || '';
    $('#sheetBody').innerHTML = opts.body || '';
    $('#sheetFoot').innerHTML = opts.foot || '';
    $('#overlay').classList.add('is-open');
    $('#overlay').setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (opts.onMount) opts.onMount();
  }
  function closeSheet() {
    $('#overlay').classList.remove('is-open');
    $('#overlay').setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocused && lastFocused.focus) try { lastFocused.focus(); } catch(e) {}
  }

  function statusChip(status, label) {
    var st = STATUS[status] || STATUS.pending;
    var text = label || t(st.label);
    return '<span class="status-chip status-' + status + '"><span class="material-symbols-outlined" aria-hidden="true">' + st.icon + '</span>' + escapeHtml(text) + '</span>';
  }

  function avatar(name, cls) {
    var h = hash(name) % 5;
    return '<div class="avatar avatar-' + h + ' ' + (cls||'') + '" aria-hidden="true">' + escapeHtml(initials(name)) + '</div>';
  }

  function setRoute(route) {
    currentRoute = route;
    if (location.hash !== '#' + route) { try { history.replaceState(null, '', '#' + route); } catch (e) { location.hash = route; } }
    $$('.nav-item, .bn-item').forEach(function (el) { el.classList.toggle('is-active', el.getAttribute('data-route') === route); });
    render();
  }

  function navigate(hash) { location.hash = hash; }

  function render() {
    var route = currentRoute;
    var titles = { today: t('tab.today'), customers: t('tab.customers'), billing: t('tab.billing'), settings: t('tab.settings') };
    var eyebrows = { today: t('eyebrow.daily'), customers: t('eyebrow.people'), billing: t('eyebrow.money'), settings: t('eyebrow.config') };
    document.documentElement.lang = (S.vendor && S.vendor.language) || 'en';
    $('#pageTitle').textContent = titles[route] || 'Smart Milk';
    $('#eyebrow').textContent = eyebrows[route] || '';
    $('#vendorMini').textContent = S.vendor.businessName + '\n' + (S.vendor.name || '');
    updateSyncUI();
    var content = $('#content');
    if (route === 'today') content.innerHTML = renderToday();
    else if (route === 'customers') content.innerHTML = renderCustomers();
    else if (route === 'billing') content.innerHTML = renderBilling();
    else if (route === 'settings') content.innerHTML = renderSettings();
    bindRouteEvents();
    applyI18nStatic();
  }

  function applyI18nStatic() {
    $$('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (k) el.textContent = t(k);
    });
  }
  function renderToday() {
    var date = selectedDate;
    var list = activeCustomers();
    var delivered = 0, pending = 0, litres = 0, extrasCount = 0;
    var rows = list.map(function (c) {
      var st = resolveState(c, date);
      var isDelivered = st.status === 'delivered';
      var isSkipped = st.status === 'skipped';
      var isPaused = st.status === 'paused';
      if (isDelivered) { delivered++; litres = round2(litres + num(st.qty)); }
      else if (!isPaused && !isFuture(date) && !st.entry) { pending++; }
      else if (!isPaused && isFuture(date)) { /* planned */ }
      else if (!isPaused && !isDelivered && !isSkipped) { pending++; }
      extrasCount += (st.extras ? st.extras.length : 0);
      litres = round2(litres + (st.extras || []).reduce(function(s,e){ return s + num(e.qty); }, 0));
      var extraBadge = st.extras && st.extras.length ? '<span class="extra-badge">+' + st.extras.reduce(function(s,e){return s+num(e.qty);},0).toFixed(2).replace(/\.00$/,'').replace(/(\.\d)0$/,'') + 'L extra</span>' : '';
      var status = st.status;
      if (!st.entry && !isPaused && !isFuture(date)) status = 'pending';
      if (!st.entry && !isPaused && isFuture(date)) status = 'planned';
      return '<div class="delivery-row" data-cid="' + escapeHtml(c.id) + '">' +
        '<div class="delivery-left">' + avatar(displayName(c)) +
          '<div class="delivery-main"><div class="delivery-name">' + escapeHtml(displayName(c)) + '</div>' +
          '<div class="delivery-meta"><span class="tnum">' + escapeHtml(litresFmt(scheduledQtyFor(c,date))) + '</span><span class="meta-dot"></span><span>' + escapeHtml(c.address || '') + '</span>' + extraBadge + '</div></div>' +
        '</div>' +
        '<div class="delivery-right">' +
          '<div class="qty-stepper" aria-label="Quantity">' +
            '<button class="qty-btn" data-action="qty-dec" data-cid="' + escapeHtml(c.id) + '" aria-label="Decrease quantity">' + icon('remove') + '</button>' +
            '<span class="qty-val tnum">' + escapeHtml(formatQty(st.qty || scheduledQtyFor(c,date))) + '<small>L</small></span>' +
            '<button class="qty-btn" data-action="qty-inc" data-cid="' + escapeHtml(c.id) + '" aria-label="Increase quantity">' + icon('add') + '</button>' +
          '</div>' +
          '<div class="row-actions">' +
            '<button class="action-chip ' + (isDelivered ? 'is-delivered' : '') + '" data-action="mark-delivered" data-cid="' + escapeHtml(c.id) + '">' + icon('check_circle', isDelivered?'is-filled':'') + '<span>' + t('status.delivered') + '</span></button>' +
            '<button class="action-chip ' + (isSkipped ? 'is-skipped' : '') + '" data-action="mark-skipped" data-cid="' + escapeHtml(c.id) + '">' + icon('block') + '<span>' + t('status.skipped') + '</span></button>' +
            '<button class="action-chip ' + (isPaused ? 'is-paused' : '') + '" data-action="mark-paused" data-cid="' + escapeHtml(c.id) + '">' + icon('pause_circle') + '<span>' + t('status.paused') + '</span></button>' +
            '<button class="action-chip action-chip-ghost" data-action="add-extra" data-cid="' + escapeHtml(c.id) + '">' + icon('add_circle') + '<span>' + t('today.addExtra') + '</span></button>' +
          '</div>' +
          '<div class="row-status">' + statusChip(status) + '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    var futureBanner = isFuture(date) ? '<div class="inline-note inline-note-warn">' + icon('info') + '<div><strong>' + t('today.future') + '</strong><div class="inline-note-sub">' + t('today.futureNote') + '</div></div></div>' : '';
    var empty = !list.length ? '<div class="empty-state">' + icon('group', 'empty-ico') + '<p class="empty-title">' + t('today.empty') + '</p><button class="btn btn-primary" data-action="go-customers-add">' + icon('add') + '<span>' + t('cust.add') + '</span></button></div>' : '';

    return '<div class="page-stack">' +
      '<div class="page-topline"><div><p class="page-sub">' + escapeHtml(t('today.subtitle')) + '</p></div>' +
      '<div class="date-nav">' +
        '<button class="icon-btn" data-action="prev-day" aria-label="Previous day">' + icon('chevron_left') + '</button>' +
        '<button class="date-pill" data-action="pick-today" title="Jump to today">' + icon('calendar_today') + '<span>' + escapeHtml(formatDate(date)) + '</span></button>' +
        '<button class="icon-btn" data-action="next-day" aria-label="Next day">' + icon('chevron_right') + '</button>' +
      '</div></div>' +
      futureBanner +
      '<div class="summary-grid">' +
        summaryCard('check_circle', t('today.delivered'), String(delivered), 'summary-delivered') +
        summaryCard('pending', t('today.notMarked'), String(Math.max(0, list.length - delivered - list.filter(function(c){ var s=resolveState(c,date); return s.status==='skipped'||s.status==='paused'; }).length)), 'summary-pending') +
        summaryCard('water_drop', t('today.litres'), litres.toFixed(2).replace(/\.00$/,'').replace(/(\.\d)0$/,'') + ' L', 'summary-neutral') +
        summaryCard('add_circle', t('today.extras'), String(S.deliveryEntries.filter(function(e){ return e.deliveryDate===date && e.isExtra; }).length), 'summary-extra') +
      '</div>' +
      '<div class="panel">' +
        '<div class="panel-head"><div><h2 class="panel-title">' + t('tab.today') + '</h2><p class="panel-sub">' + escapeHtml(formatDate(date)) + ' · ' + list.length + ' ' + t('form.customers').toLowerCase() + '</p></div>' +
        '<div class="panel-actions"><button class="btn btn-tonal" data-action="mark-rest" ' + (isFuture(date)||!list.length ? 'disabled' : '') + '>' + icon('done_all') + '<span>' + t('today.markRest') + '</span></button></div></div>' +
        '<div class="delivery-list">' + (rows || empty) + '</div>' +
      '</div>' +
    '</div>';
  }

  function summaryCard(ico, label, value, cls) {
    return '<div class="summary-card ' + (cls||'') + '"><div class="summary-top"><span class="material-symbols-outlined summary-ico" aria-hidden="true">' + ico + '</span><span class="summary-label">' + escapeHtml(label) + '</span></div><div class="summary-value tnum">' + escapeHtml(value) + '</div></div>';
  }
  function litresFmt(n){ return formatQty(n) + ' L'; }
  function formatQty(n){ var v = round2(n); return (v%1===0?String(v.toFixed(0)):v.toFixed(2).replace(/0$/,'')); }
  function renderCustomers() {
    var q = customerSearch.trim().toLowerCase();
    var list = S.customers.filter(function(c){ return !!c.isArchived === showArchived; })
      .filter(function(c){ return !q || (c.name||'').toLowerCase().indexOf(q)>=0 || (c.nameHi||'').toLowerCase().indexOf(q)>=0 || (c.nameGu||'').toLowerCase().indexOf(q)>=0 || (c.mobile||'').toLowerCase().indexOf(q)>=0; })
      .sort(function(a,b){ return (a.routeOrder||0)-(b.routeOrder||0) || displayName(a).localeCompare(displayName(b)); });
    var cards = list.map(customerCardHtml).join('');
    return '<div class="page-stack">' +
      '<div class="page-topline"><p class="page-sub">' + escapeHtml(t('cust.subtitle')) + '</p>' +
      '<button class="btn btn-primary" data-action="go-customers-add">' + icon('add') + '<span>' + t('cust.add') + '</span></button></div>' +
      '<div class="customer-toolbar">' +
        '<div class="search-field">' + icon('search') + '<input id="customerSearch" type="search" value="' + escapeHtml(customerSearch) + '" placeholder="' + escapeHtml(t('cust.search')) + '" aria-label="' + escapeHtml(t('common.search')) + '"></div>' +
        '<div class="segmented">' +
          '<button class="seg ' + (!showArchived?'is-active':'') + '" data-action="show-active">' + t('common.active') + '</button>' +
          '<button class="seg ' + (showArchived?'is-active':'') + '" data-action="show-archived">' + t('common.archived') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="card-grid" id="customerGrid">' + (cards || emptyState('group', t('cust.empty'))) + '</div>' +
    '</div>';
  }

  function customerCardHtml(c) {
    var rate = rateFor(c.id, isoDate(new Date()));
    var outstanding = customerOutstanding(c.id);
    return '<article class="customer-card" data-cid="' + escapeHtml(c.id) + '">' +
      '<div class="customer-card-head">' + avatar(displayName(c), 'avatar-lg') +
      '<div class="customer-card-id"><h3 class="customer-name">' + escapeHtml(displayName(c)) + '</h3><p class="customer-meta">' + escapeHtml(c.mobile || '—') + '</p><p class="customer-meta">' + escapeHtml(c.address || '') + '</p></div>' +
      statusChip(c.isArchived ? 'paused' : 'delivered', c.isArchived ? t('common.archived') : t('common.active')) +
      '</div>' +
      '<div class="customer-metrics">' +
        '<div><span class="metric-label">' + t('cust.defaultQty') + '</span><strong class="tnum">' + escapeHtml(litres(c.defaultQty)) + '</strong></div>' +
        '<div><span class="metric-label">' + t('cust.rate') + '</span><strong class="tnum">' + escapeHtml(money(rate)) + '/L</strong></div>' +
        '<div><span class="metric-label">' + t('cust.outstanding') + '</span><strong class="tnum ' + (outstanding>0?'money-due':'money-paid') + '">' + escapeHtml(money(outstanding)) + '</strong></div>' +
      '</div>' +
      '<div class="customer-card-actions">' +
        '<button class="btn btn-tonal" data-action="open-customer" data-cid="' + escapeHtml(c.id) + '">' + icon('visibility') + '<span>' + t('common.view') + '</span></button>' +
        '<button class="btn btn-outline" data-action="edit-customer" data-cid="' + escapeHtml(c.id) + '">' + icon('edit') + '<span>' + t('common.edit') + '</span></button>' +
        '<button class="btn btn-outline" data-action="pause-customer" data-cid="' + escapeHtml(c.id) + '">' + icon('pause_circle') + '<span>' + t('cust.pause') + '</span></button>' +
        '<button class="icon-btn" data-action="toggle-archive" data-cid="' + escapeHtml(c.id) + '" aria-label="' + escapeHtml(c.isArchived ? t('cust.restore') : t('cust.archive')) + '">' + icon(c.isArchived ? 'unarchive' : 'archive') + '</button>' +
      '</div>' +
    '</article>';
  }

  function emptyState(ico, msg) {
    return '<div class="empty-state">' + icon(ico, 'empty-ico') + '<p class="empty-title">' + escapeHtml(msg) + '</p></div>';
  }

  function calendarHtml(customer, month) {
    var start = parseDate(monthStart(month)).getDay();
    var totalDays = daysInMonth(month);
    var cells = '';
    for (var i=0;i<start;i++) cells += '<div class="cal-cell cal-blank"></div>';
    var deliveredDays=0, skippedDays=0, pausedDays=0, extraCount=0, litresSum=0;
    for (var d=1; d<=totalDays; d++) {
      var date = month + '-' + String(d).padStart(2,'0');
      var st = resolveState(customer, date);
      var status = st.status;
      if (!st.entry && !isFuture(date) && status === 'planned') status = 'delivered'; // default shown as delivered unless recorded otherwise
      if (status==='delivered') { deliveredDays++; litresSum=round2(litresSum+num(st.qty)); }
      if (status==='skipped') skippedDays++;
      if (status==='paused') pausedDays++;
      if (st.extras && st.extras.length) { extraCount += st.extras.length; litresSum=round2(litresSum + st.extras.reduce(function(s,e){return s+num(e.qty);},0)); }
      var stt = STATUS[status] || STATUS.pending;
      cells += '<button class="cal-cell cal-' + status + '" data-action="calendar-day" data-cid="' + escapeHtml(customer.id) + '" data-date="' + date + '" title="' + escapeHtml(t(stt.label)) + '"><span class="cal-num tnum">' + d + '</span><span class="material-symbols-outlined cal-ico" aria-hidden="true">' + stt.icon + '</span></button>';
    }
    return '<div class="calendar">' +
      '<div class="calendar-head">' + [0,1,2,3,4,5,6].map(function(w){ return '<div class="cal-week">' + t('week.'+w) + '</div>'; }).join('') + '</div>' +
      '<div class="calendar-grid">' + cells + '</div>' +
      '<div class="calendar-foot">' +
        '<span class="cal-legend">' + icon('check_circle') + ' ' + deliveredDays + '</span>' +
        '<span class="cal-legend">' + icon('block') + ' ' + skippedDays + '</span>' +
        '<span class="cal-legend">' + icon('pause_circle') + ' ' + pausedDays + '</span>' +
        '<span class="cal-legend">' + icon('add_circle') + ' ' + extraCount + '</span>' +
        '<span class="cal-total tnum">' + icon('water_drop') + ' ' + litresSum.toFixed(2).replace(/\.00$/,'') + ' L</span>' +
      '</div></div>';
  }

  function customerDetailBody(customer) {
    var month = calendarMonth;
    var bills = customerBills(customer.id).slice(0,6);
    var pays = customerPayments(customer.id).slice(0,6);
    var out = customerOutstanding(customer.id);
    var pauseList = S.pauses.filter(function(p){ return !p.cancelledAt && p.customerIds.indexOf(customer.id)>=0; });
    return '<div class="sheet-section">' +
      '<div class="detail-hero">' + avatar(displayName(customer), 'avatar-xl') + '<div class="detail-hero-main"><h3 class="detail-name">' + escapeHtml(displayName(customer)) + '</h3><p class="detail-meta">' + escapeHtml(customer.mobile || '—') + '</p><p class="detail-meta">' + escapeHtml(customer.address || '') + '</p></div></div>' +
      '<div class="mini-stats">' +
        '<div><span class="metric-label">' + t('cust.defaultQty') + '</span><strong class="tnum">' + escapeHtml(litres(customer.defaultQty)) + '</strong></div>' +
        '<div><span class="metric-label">' + t('cust.rate') + '</span><strong class="tnum">' + escapeHtml(money(rateFor(customer.id,isoDate(new Date())))) + '/L</strong></div>' +
        '<div><span class="metric-label">' + t('cust.outstanding') + '</span><strong class="tnum ' + (out>0?'money-due':'money-paid') + '">' + escapeHtml(money(out)) + '</strong></div>' +
      '</div>' +
      '<div class="quick-actions">' +
        '<button class="btn btn-tonal" data-action="edit-customer" data-cid="' + escapeHtml(customer.id) + '">' + icon('edit') + '<span>' + t('common.edit') + '</span></button>' +
        '<button class="btn btn-outline" data-action="pause-customer" data-cid="' + escapeHtml(customer.id) + '">' + icon('pause_circle') + '<span>' + t('cust.pause') + '</span></button>' +
        '<button class="btn btn-outline" data-action="payment-customer" data-cid="' + escapeHtml(customer.id) + '">' + icon('payments') + '<span>' + t('cust.payment') + '</span></button>' +
        '<button class="btn btn-outline" data-action="generate-one" data-cid="' + escapeHtml(customer.id) + '">' + icon('receipt_long') + '<span>' + t('cust.generateBill') + '</span></button>' +
      '</div>' +
    '</div>' +
    '<div class="sheet-section">' +
      '<div class="section-head"><h3 class="section-title">' + t('cust.calendar') + '</h3><div class="month-nav small"><button class="icon-btn" data-action="cal-prev" data-cid="' + escapeHtml(customer.id) + '">' + icon('chevron_left') + '</button><strong class="month-label">' + escapeHtml(formatMonth(month)) + '</strong><button class="icon-btn" data-action="cal-next" data-cid="' + escapeHtml(customer.id) + '">' + icon('chevron_right') + '</button></div></div>' +
      calendarHtml(customer, month) +
    '</div>' +
    (pauseList.length ? '<div class="sheet-section"><h3 class="section-title">' + t('cust.pause') + '</h3><div class="pause-list">' + pauseList.map(function(p){ return '<div class="pause-item">' + icon('pause_circle') + '<span>' + formatDate(p.startDate) + ' – ' + formatDate(p.endDate) + (p.note?' · '+escapeHtml(p.note):'') + '</span><button class="icon-btn" data-action="cancel-pause" data-id="' + escapeHtml(p.id) + '" data-cid="' + escapeHtml(customer.id) + '" aria-label="Cancel pause">' + icon('close') + '</button></div>'; }).join('') + '</div></div>' : '') +
    '<div class="sheet-section"><h3 class="section-title">' + t('cust.bills') + '</h3><div class="mini-list">' + (bills.length ? bills.map(function(b){ return '<button class="mini-row mini-row-btn" data-action="open-bill" data-id="' + escapeHtml(b.id) + '"><div><strong>' + escapeHtml(formatMonth(monthKey(b.periodStart))) + '</strong><span class="mini-sub">' + escapeHtml(litres(b.totalQty)) + ' · ' + escapeHtml(money(b.amountDue)) + '</span></div>' + statusChip(b.status) + '</button>'; }).join('') : '<p class="muted">' + t('bill.empty') + '</p>') + '</div></div>' +
    '<div class="sheet-section"><h3 class="section-title">' + t('cust.payments') + '</h3><div class="mini-list">' + (pays.length ? pays.map(function(p){ return '<div class="mini-row"><div><strong>' + escapeHtml(money(p.amount)) + '</strong><span class="mini-sub">' + escapeHtml(formatDate(p.paidOn)) + ' · ' + escapeHtml(p.mode) + (p.reference?' · '+escapeHtml(p.reference):'') + '</span></div><button class="icon-btn" data-action="delete-payment" data-id="' + escapeHtml(p.id) + '" data-cid="' + escapeHtml(customer.id) + '" aria-label="Delete payment">' + icon('delete') + '</button></div>'; }).join('') : '<p class="muted">No payments recorded.</p>') + '</div></div>';
  }

  function openCustomerSheet(id) {
    var c = customerById(id); if (!c) return;
    calendarMonth = monthKey(selectedDate);
    openSheet({ eyebrow: t('eyebrow.people'), title: t('sheet.customerDetails'), sub: displayName(c), body: customerDetailBody(c),
      foot: '<button class="btn btn-outline" data-action="close-sheet">' + t('common.close') + '</button>' });
  }
  function refreshCustomerSheet(id) {
    var c = customerById(id); if (!c || !$('#overlay').classList.contains('is-open')) return;
    $('#sheetBody').innerHTML = customerDetailBody(c);
  }

  /* ---- billing screen ---- */
  function renderBilling() {
    var month = selectedMonth;
    var bills = monthBills(month).sort(function(a,b){ return displayName(customerById(a.customerId)).localeCompare(displayName(customerById(b.customerId))); });
    var due = bills.reduce(function(s,b){ return round2(s+num(b.amountDue)); },0);
    var payable = bills.reduce(function(s,b){ return round2(s+num(b.amountPayable)); },0);
    var paid = bills.reduce(function(s,b){ return round2(s+num(b.paymentsInPeriod)); },0);
    var litresSum = bills.reduce(function(s,b){ return round2(s+num(b.totalQty)); },0);
    var rows = bills.map(function(b){
      var c = customerById(b.customerId);
      return '<div class="bill-row" data-id="' + escapeHtml(b.id) + '">' +
        '<div class="bill-row-main">' + avatar(displayName(c)) + '<div><div class="bill-customer">' + escapeHtml(displayName(c)) + '</div><div class="bill-sub tnum">' + escapeHtml(litres(b.totalQty)) + ' · ' + escapeHtml(money(b.amountDue)) + '</div></div></div>' +
        '<div class="bill-payable"><span class="metric-label">' + t('bill.payable') + '</span><strong class="tnum ' + (num(b.amountPayable)>0?'money-due':'money-paid') + '">' + escapeHtml(money(b.amountPayable)) + '</strong></div>' +
        '<div class="bill-status">' + statusChip(b.status) + '</div>' +
        '<div class="bill-actions"><button class="btn btn-tonal" data-action="open-bill" data-id="' + escapeHtml(b.id) + '">' + icon('visibility') + '<span>' + t('common.view') + '</span></button>' +
        (b.status==='draft' ? '<button class="btn btn-outline" data-action="finalise-bill" data-id="' + escapeHtml(b.id) + '">' + icon('lock') + '<span>' + t('bill.finalise') + '</span></button>' : '') + '</div>' +
      '</div>';
    }).join('');

    return '<div class="page-stack">' +
      '<div class="page-topline"><p class="page-sub">' + escapeHtml(t('bill.subtitle')) + '</p>' +
      '<div class="month-nav"><button class="icon-btn" data-action="bill-prev" aria-label="Previous month">' + icon('chevron_left') + '</button><strong class="month-label">' + escapeHtml(formatMonth(month)) + '</strong><button class="icon-btn" data-action="bill-next" aria-label="Next month">' + icon('chevron_right') + '</button><button class="btn btn-primary" data-action="generate-all">' + icon('auto_awesome') + '<span>' + t('bill.generateAll') + '</span></button></div></div>' +
      '<div class="summary-grid">' +
        summaryCard('receipt_long', t('bill.amountDue'), money(due), 'summary-neutral') +
        summaryCard('payments', t('bill.payments'), money(paid), 'summary-delivered') +
        summaryCard('account_balance_wallet', t('bill.payable'), money(payable), 'summary-pending') +
        summaryCard('water_drop', t('bill.totalLitres'), litresSum.toFixed(2).replace(/\.00$/,'') + ' L', 'summary-extra') +
      '</div>' +
      '<div class="panel"><div class="panel-head"><div><h2 class="panel-title">' + t('bill.month') + '</h2><p class="panel-sub">' + escapeHtml(formatMonth(month)) + '</p></div><div class="panel-actions"><button class="btn btn-outline" data-action="open-outstanding">' + icon('list_alt') + '<span>Outstanding</span></button></div></div>' +
      '<div class="bill-list">' + (rows || emptyState('receipt_long', t('bill.empty'))) + '</div></div>' +
    '</div>';
  }

  function billDetailBody(bill) {
    var c = customerById(bill.customerId);
    var grouped = {};
    bill.lines.forEach(function(l){ var key = l.kind + '-' + l.rate; if(!grouped[key]) grouped[key]={kind:l.kind,rate:l.rate,qty:0,amount:0,days:0}; grouped[key].qty=round2(grouped[key].qty+num(l.qty)); grouped[key].amount=round2(grouped[key].amount+num(l.amount)); grouped[key].days++; });
    var lineRows = Object.keys(grouped).map(function(k){ var g=grouped[k]; return '<div class="line-row"><div><strong>' + escapeHtml(t('status.'+(g.kind==='regular'?'delivered':'extra'))) + '</strong><span class="mini-sub">' + g.days + ' × ' + escapeHtml(money(g.rate)) + '/L</span></div><span class="tnum">' + escapeHtml(litres(g.qty)) + '</span><strong class="tnum">' + escapeHtml(money(g.amount)) + '</strong></div>'; }).join('');
    if (bill.roundingDiff) lineRows += '<div class="line-row"><div><strong>' + t('bill.rounding') + '</strong></div><span></span><strong class="tnum">' + escapeHtml(money(bill.roundingDiff)) + '</strong></div>';
    return '<div class="sheet-section"><div class="detail-hero">' + avatar(displayName(c),'avatar-xl') + '<div class="detail-hero-main"><h3 class="detail-name">' + escapeHtml(displayName(c)) + '</h3><p class="detail-meta">' + escapeHtml(formatMonth(monthKey(bill.periodStart))) + '</p></div>' + statusChip(bill.status) + '</div>' +
      (bill.status==='finalised' ? '<p class="lock-note">' + icon('lock') + ' ' + t('msg.finalised') + '</p>' : '<p class="lock-note lock-note-info">' + icon('info') + ' ' + t('bill.unfinalisedNote') + '</p>') +
      '</div>' +
      '<div class="sheet-section"><h3 class="section-title">' + t('bill.lines') + '</h3><div class="line-list">' + (lineRows || '<p class="muted">No lines.</p>') + '</div></div>' +
      '<div class="sheet-section"><div class="totals">' +
        totalRow(t('bill.totalLitres'), litres(bill.totalQty)) +
        totalRow(t('bill.amountDue'), money(bill.amountDue)) +
        totalRow(t('bill.previous'), money(bill.previousBalance)) +
        totalRow(t('bill.adjustments'), money(bill.adjustments)) +
        totalRow(t('bill.payments'), '− ' + money(bill.paymentsInPeriod || 0)) +
        '<div class="total-row total-grand"><span>' + t('bill.payable') + '</span><strong class="tnum">' + escapeHtml(money(bill.amountPayable)) + '</strong></div>' +
      '</div></div>';
  }
  function totalRow(label,val){ return '<div class="total-row"><span>' + escapeHtml(label) + '</span><strong class="tnum">' + escapeHtml(val) + '</strong></div>'; }

  function openBillSheet(id) {
    var b = billById(id); if(!b) return;
    openSheet({ eyebrow: t('eyebrow.money'), title: t('sheet.bill'), sub: displayName(customerById(b.customerId)) + ' · ' + formatMonth(monthKey(b.periodStart)),
      body: billDetailBody(b),
      foot: '<button class="btn btn-outline" data-action="close-sheet">' + t('common.close') + '</button>' +
        (b.status==='draft' ? '<button class="btn btn-primary" data-action="finalise-bill" data-id="' + escapeHtml(b.id) + '">' + icon('lock') + '<span>' + t('bill.finalise') + '</span></button>' : '') +
        '<button class="btn btn-tonal" data-action="open-statement" data-id="' + escapeHtml(b.id) + '">' + icon('qr_code_2') + '<span>' + t('bill.statement') + '</span></button>' +
        '<button class="btn btn-primary" data-action="share-whatsapp" data-id="' + escapeHtml(b.id) + '">' + icon('chat') + '<span>' + t('bill.whatsapp') + '</span></button>' });
  }

  function upiPayload(bill) {
    var c = customerById(bill.customerId);
    var v = S.vendor;
    var payload = 'upi://pay?pa=' + encodeURIComponent(v.upiId || '') + '&pn=' + encodeURIComponent(v.businessName || v.name || '') + '&cu=INR&tn=' + encodeURIComponent(monthKey(bill.periodStart) + '-' + shortId(c.id));
    if (bill.status === 'finalised') payload += '&am=' + bill.amountPayable.toFixed(2);
    return payload;
  }
  function qrSvg(payload) {
    try {
      if (!window.qrcode) return '<div class="qr-fallback">' + icon('qr_code') + '<span>QR unavailable</span></div>';
      var qr = qrcode(0, 'M'); qr.addData(payload); qr.make();
      return qr.createSvgTag(4, 2);
    } catch(e) { return '<div class="qr-fallback">' + icon('qr_code') + '<span>QR error</span></div>'; }
  }
  function statementCounts(bill) {
    var entries = S.deliveryEntries.filter(function(e){ return e.customerId===bill.customerId && e.deliveryDate>=bill.periodStart && e.deliveryDate<=bill.periodEnd; });
    var delivered = entries.filter(function(e){ return !e.isExtra && e.status==='delivered'; }).length;
    var skipped = entries.filter(function(e){ return !e.isExtra && e.status==='skipped'; }).length;
    var paused = entries.filter(function(e){ return !e.isExtra && e.status==='paused'; }).length;
    var extra = entries.filter(function(e){ return e.isExtra; }).length;
    return { delivered: delivered, skipped: skipped, paused: paused, extra: extra };
  }
  function statementHtml(bill) {
    var c = customerById(bill.customerId);
    var v = S.vendor;
    var counts = statementCounts(bill);
    var showQr = c.showUpiQr !== false && S.settings.showUpiQr !== false;
    return '<div class="statement-paper">' +
      '<div class="statement-head"><div class="statement-brand">' + icon('local_drink','is-filled') + '<div><strong>' + escapeHtml(v.businessName || v.name) + '</strong><span>' + escapeHtml(v.mobile || '') + '</span></div></div>' +
      statusChip(bill.status) + '</div>' +
      '<div class="statement-title"><h3>' + t('stmt.title') + '</h3><p>' + escapeHtml(formatMonth(monthKey(bill.periodStart))) + '</p></div>' +
      '<div class="statement-customer"><div><span class="metric-label">' + t('stmt.customer') + '</span><strong>' + escapeHtml(displayName(c)) + '</strong></div><div><span class="metric-label">' + t('stmt.period') + '</span><strong>' + escapeHtml(bill.periodStart) + ' – ' + escapeHtml(bill.periodEnd) + '</strong></div></div>' +
      '<div class="statement-stats">' + summaryCard('check_circle', t('stmt.deliveredDays'), String(counts.delivered)) + summaryCard('block', t('stmt.skippedDays'), String(counts.skipped)) + summaryCard('pause_circle', t('stmt.pausedDays'), String(counts.paused)) + summaryCard('add_circle', t('stmt.extraDays'), String(counts.extra)) + '</div>' +
      '<div class="statement-totals">' + totalRow(t('bill.totalLitres'), litres(bill.totalQty)) + totalRow(t('bill.amountDue'), money(bill.amountDue)) + totalRow(t('bill.previous'), money(bill.previousBalance)) + totalRow(t('bill.adjustments'), money(bill.adjustments)) + totalRow(t('bill.payments'), '− ' + money(bill.paymentsInPeriod||0)) + '<div class="total-row total-grand"><span>' + t('bill.payable') + '</span><strong class="tnum">' + escapeHtml(money(bill.amountPayable)) + '</strong></div></div>' +
      (showQr ? '<div class="statement-qr"><div class="qr-box">' + qrSvg(upiPayload(bill)) + '</div><div><strong>' + t('stmt.payNow') + '</strong><p class="tnum">' + escapeHtml(money(bill.amountPayable)) + '</p><span class="metric-label">' + t('stmt.upi') + '</span><p class="upi-id">' + escapeHtml(v.upiId || '—') + '</p></div></div>' : '') +
      '<p class="statement-footer">' + escapeHtml(v.footer || t('stmt.informational')) + '</p>' +
    '</div>';
  }
  function statementText(bill) {
    var c = customerById(bill.customerId); var v = S.vendor; var counts = statementCounts(bill);
    return [v.businessName || v.name, t('stmt.title') + ' — ' + formatMonth(monthKey(bill.periodStart)), t('stmt.customer') + ': ' + displayName(c),
      t('bill.totalLitres') + ': ' + litres(bill.totalQty), t('bill.amountDue') + ': ' + money(bill.amountDue),
      t('bill.previous') + ': ' + money(bill.previousBalance), t('bill.adjustments') + ': ' + money(bill.adjustments),
      t('bill.payments') + ': ' + money(bill.paymentsInPeriod||0), t('bill.payable') + ': ' + money(bill.amountPayable),
      t('stmt.deliveredDays') + ': ' + counts.delivered + ', ' + t('stmt.skippedDays') + ': ' + counts.skipped + ', ' + t('stmt.pausedDays') + ': ' + counts.paused,
      t('stmt.upi') + ': ' + v.upiId, upiPayload(bill), v.footer || t('stmt.informational')].join('\n');
  }
  function openStatementSheet(id) {
    var b = billById(id); if(!b) return;
    openSheet({ eyebrow: t('eyebrow.money'), title: t('sheet.statement'), sub: displayName(customerById(b.customerId)) + ' · ' + formatMonth(monthKey(b.periodStart)),
      body: statementHtml(b),
      foot: '<button class="btn btn-outline" data-action="close-sheet">' + t('common.close') + '</button>' +
        '<button class="btn btn-outline" data-action="download-statement" data-id="' + escapeHtml(b.id) + '">' + icon('download') + '<span>' + t('stmt.download') + '</span></button>' +
        '<button class="btn btn-primary" data-action="share-statement" data-id="' + escapeHtml(b.id) + '">' + icon('share') + '<span>' + t('bill.share') + '</span></button>' +
        '<button class="btn btn-tonal" data-action="share-whatsapp" data-id="' + escapeHtml(b.id) + '">' + icon('chat') + '<span>' + t('bill.whatsapp') + '</span></button>' });
  }
  function downloadFile(name, content, type) {
    var blob = new Blob([content], { type: type || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1500);
  }
  function downloadStatement(id) {
    var b = billById(id); if(!b) return;
    var html = '<!doctype html><html><head><meta charset="utf-8"><title>Statement</title><link href="https://fonts.googleapis.com/css2?family=Inter&display=swap" rel="stylesheet"><style>body{font-family:Inter,system-ui,sans-serif;margin:32px;color:#191C1D}.paper{max-width:640px;margin:auto;border:1px solid #D5DDE1;border-radius:16px;padding:24px}.row{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #ECEEEF}.grand{font-size:20px;font-weight:700;border:none}.qr{display:flex;gap:20px;align-items:center;margin-top:20px}.qr svg{max-width:180px}.muted{color:#4B626A}</style></head><body><div class="paper">' + statementHtml(b) + '</div><script>window.print()<\/script></body></html>';
    downloadFile('smart-milk-statement-' + monthKey(b.periodStart) + '-' + shortId(b.customerId) + '.html', html, 'text/html;charset=utf-8');
    toast(t('msg.exported'), 'ok');
  }
  function shareStatement(id) {
    var b = billById(id); if(!b) return;
    var text = statementText(b);
    var file = new File([text], 'smart-milk-statement-' + monthKey(b.periodStart) + '-' + shortId(b.customerId) + '.txt', { type: 'text/plain;charset=utf-8' });
    if (navigator.share) {
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ title: t('stmt.title'), text: text.slice(0,180), files: [file] }).catch(function(){ toast(t('msg.shareError'),'warn'); });
        } else {
          navigator.share({ title: t('stmt.title'), text: text }).catch(function(){ toast(t('msg.shareError'),'warn'); });
        }
        return;
      } catch(e) { /* fall through */ }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function(){ toast(t('msg.clipboard'),'ok'); }).catch(function(){ downloadFile('statement.txt', text); });
    } else { downloadFile('statement.txt', text); toast(t('msg.exported'),'ok'); }
  }

  function whatsappNumber(mobile) {
    var d = String(mobile || '').replace(/[^\d]/g, '');
    if (!d) return '';
    if (d.length === 10) d = '91' + d;
    else if (d.length === 11 && d.charAt(0) === '0') d = '91' + d.slice(1);
    return d;
  }
  function shareWhatsApp(id) {
    var b = billById(id); if (!b) return;
    var c = customerById(b.customerId);
    var text = statementText(b);
    var num = whatsappNumber(c && c.mobile);
    var url = num ? ('https://wa.me/' + num + '?text=' + encodeURIComponent(text)) : ('https://wa.me/?text=' + encodeURIComponent(text));
    if (!num) toast(t('msg.noMobile'), 'warn');
    window.open(url, '_blank');
  }

  function openOutstandingSheet() {
    var rows = activeCustomers().map(function(c){ return { c:c, amt:customerOutstanding(c.id) }; }).filter(function(r){ return r.amt>0; }).sort(function(a,b){ return b.amt-a.amt; });
    var body = '<div class="mini-list">' + (rows.length ? rows.map(function(r){ return '<div class="mini-row"><div><strong>' + escapeHtml(displayName(r.c)) + '</strong><span class="mini-sub">' + escapeHtml(r.c.mobile||'') + '</span></div><strong class="tnum money-due">' + escapeHtml(money(r.amt)) + '</strong></div>'; }).join('') : '<p class="muted">All settled.</p>') + '</div>';
    openSheet({ eyebrow:t('eyebrow.money'), title:'Outstanding', sub:formatMonth(selectedMonth), body:body, foot:'<button class="btn btn-outline" data-action="close-sheet">'+t('common.close')+'</button>' });
  }

  function renderSettings() {
    var v = S.vendor;
    return '<div class="page-stack">' +
      '<p class="page-sub">' + escapeHtml(t('set.subtitle')) + '</p>' +
      '<div class="settings-grid">' +
        '<section class="panel settings-card"><div class="panel-head"><div><h2 class="panel-title">' + t('set.profile') + '</h2><p class="panel-sub">' + escapeHtml(v.name || '') + '</p></div></div>' +
          '<div class="form-grid">' + field('setName','text',t('common.name'), v.name) + field('setBiz','text',t('form.businessName'), v.businessName) + field('setMobile','text',t('common.mobile'), v.mobile) + field('setUpi','text',t('form.upiId'), v.upiId) +
            field('setAddress','text',t('common.address'), v.address, true) +
          '</div><div class="form-actions"><button class="btn btn-primary" data-action="save-profile">' + icon('save') + '<span>' + t('common.save') + '</span></button></div></section>' +
        '<section class="panel settings-card"><div class="panel-head"><div><h2 class="panel-title">' + t('set.prefs') + '</h2><p class="panel-sub">' + t('form.language') + ' / ' + t('form.rounding') + '</p></div></div>' +
          '<div class="form-grid">' +
            '<label class="field"><span class="field-label">' + t('form.language') + '</span><select class="input" id="setLang"><option value="en"' + (v.language==='en'?' selected':'') + '>English</option><option value="hi"' + (v.language==='hi'?' selected':'') + '>हिंदी</option><option value="gu"' + (v.language==='gu'?' selected':'') + '>ગુજરાતી</option></select></label>' +
            '<label class="field"><span class="field-label">' + t('form.rounding') + '</span><select class="input" id="setRounding"><option value="none"' + (S.settings.rounding==='none'?' selected':'') + '>' + t('form.roundNone') + '</option><option value="nearest_rupee"' + (S.settings.rounding==='nearest_rupee'?' selected':'') + '>' + t('form.roundNearest') + '</option></select></label>' +
            '<label class="field"><span class="field-label">' + t('form.theme') + '</span><select class="input" id="setTheme"><option value="light"' + (S.settings.theme==='light'?' selected':'') + '>' + t('form.light') + '</option><option value="dark"' + (S.settings.theme==='dark'?' selected':'') + '>' + t('form.dark') + '</option></select></label>' +
            '<label class="field field-check"><input type="checkbox" id="setShowQr"' + (S.settings.showUpiQr!==false?' checked':'') + '><span>' + t('form.showQr') + '</span></label>' +
            field('setFooter','text',t('form.footerText'), v.footer || '', true) +
          '</div><div class="form-actions"><button class="btn btn-primary" data-action="save-settings">' + icon('save') + '<span>' + t('common.save') + '</span></button></div></section>' +
        '<section class="panel settings-card"><div class="panel-head"><div><h2 class="panel-title">' + t('set.sync') + '</h2><p class="panel-sub">' + t('sync.sheetNote') + '</p></div></div>' +
          '<div class="sync-stats">' +
            '<div class="sync-stat"><span class="metric-label">' + t('set.outbox') + '</span><strong class="tnum">' + S.outbox.length + '</strong></div>' +
            '<div class="sync-stat"><span class="metric-label">' + t('set.lastSync') + '</span><strong>' + (S.lastSyncAt ? escapeHtml(formatDateTime(S.lastSyncAt)) : t('set.never')) + '</strong></div>' +
          '</div>' +
          '<label class="field field-check"><input type="checkbox" id="setOfflineSim"' + (S.settings.offlineSimulated?' checked':'') + '><span>' + t('set.offline') + '</span></label>' +
          '<div class="form-actions wrap"><button class="btn btn-primary" data-action="sync-now">' + icon('sync') + '<span>' + t('set.syncNow') + '</span></button>' +
            '<button class="btn btn-outline" data-action="export-json">' + icon('download') + '<span>' + t('set.exportJson') + '</span></button>' +
            '<button class="btn btn-outline" data-action="export-csv">' + icon('table') + '<span>' + t('set.exportCsv') + '</span></button>' +
            '<button class="btn btn-danger" data-action="reset-data">' + icon('restart_alt') + '<span>' + t('set.reset') + '</span></button></div>' +
        '</section>' +
      '</div></div>';
  }

  function field(id, type, label, value, full) {
    return '<label class="field' + (full?' field-full':'') + '"><span class="field-label">' + escapeHtml(label) + '</span><input class="input" id="' + id + '" type="' + type + '" value="' + escapeHtml(value == null ? '' : value) + '"></label>';
  }
  function nameChip(lang, label, value, fallback) {
    return '<span class="name-chip' + (fallback ? ' is-fallback' : '') + '" data-name-chip="' + lang + '">' +
      '<span class="name-chip-lang">' + escapeHtml(label) + '</span>' +
      '<span class="name-chip-value">' + escapeHtml(value) + '</span></span>';
  }
  function namePreviewHtml(c) {
    var en = c ? (c.name || '') : '';
    var loc = (c && NAME_I18N[c.name]) || {};
    var hi = c ? (c.nameHi || loc.hi || '') : '';
    var gu = c ? (c.nameGu || loc.gu || '') : '';
    return '<div class="name-preview field-full" id="namePreview">' +
      '<span class="name-preview-label">' + t('form.namePreview') + '</span>' +
      '<span class="name-preview-chips">' +
        nameChip('en', 'EN', en || '\u2014', false) +
        nameChip('hi', '\u0939\u093f\u0902\u0926\u0940', hi || en || '\u2014', !hi && !!en) +
        nameChip('gu', '\u0a97\u0ac1\u0a9c\u0ab0\u0abe\u0aa4\u0ac0', gu || en || '\u2014', !gu && !!en) +
      '</span></div>';
  }
  function updateNamePreview() {
    var box = $('#namePreview'); if (!box) return;
    var en = (($('#fName') || {}).value || '').trim();
    var hi = (($('#fNameHi') || {}).value || '').trim();
    var gu = (($('#fNameGu') || {}).value || '').trim();
    function set(lang, value, fallback) {
      var chip = box.querySelector('[data-name-chip="' + lang + '"]');
      if (!chip) return;
      var val = chip.querySelector('.name-chip-value');
      if (val) val.textContent = value || '\u2014';
      chip.classList.toggle('is-fallback', !!fallback);
    }
    set('en', en, false);
    set('hi', hi || en, !hi && !!en);
    set('gu', gu || en, !gu && !!en);
  }
  function formatDateTime(iso) {
    try { var d = new Date(iso); return formatDate(isoDate(d)) + ' ' + d.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}); } catch(e){ return iso; }
  }

  /* ---- sheets/forms ---- */
  function openCustomerForm(id) {
    var c = id ? customerById(id) : null;
    var rate = c ? rateFor(c.id, isoDate(new Date())) : 60;
    openSheet({
      eyebrow: t('eyebrow.people'), title: c ? t('sheet.editCustomer') : t('sheet.addCustomer'), sub: c ? displayName(c) : t('cust.subtitle'),
      body: '<div class="form-grid">' +
        field('fName','text',t('form.nameEn'), c?c.name:'', true) +
        field('fNameHi','text',t('form.nameHi'), c?(c.nameHi||''):'') +
        field('fNameGu','text',t('form.nameGu'), c?(c.nameGu||''):'') +
        namePreviewHtml(c) +
        field('fMobile','tel',t('common.mobile'), c?c.mobile:'') +
        field('fAddress','text',t('common.address'), c?c.address:'', true) +
        field('fQty','number',t('form.defaultQty'), c?c.defaultQty:1) +
        field('fRate','number',t('form.rate'), rate) +
        field('fEffective','date',t('form.effectiveFrom'), isoDate(new Date())) +
        '<label class="field"><span class="field-label">' + t('form.rounding') + '</span><select class="input" id="fRounding"><option value="inherit"' + (!c||c.rounding==='inherit'?' selected':'') + '>Default</option><option value="none"' + (c&&c.rounding==='none'?' selected':'') + '>' + t('form.roundNone') + '</option><option value="nearest_rupee"' + (c&&c.rounding==='nearest_rupee'?' selected':'') + '>' + t('form.roundNearest') + '</option></select></label>' +
        '<label class="field field-check"><input type="checkbox" id="fQr"' + (!c||c.showUpiQr!==false?' checked':'') + '><span>' + t('form.showQr') + '</span></label>' +
      '</div>',
      foot: '<button class="btn btn-outline" data-action="close-sheet">' + t('common.cancel') + '</button><button class="btn btn-primary" data-action="save-customer" data-id="' + escapeHtml(id||'') + '">' + icon('save') + '<span>' + t('common.save') + '</span></button>'
    });
  }

  function saveCustomerForm(id) {
    var name = ($('#fName').value||'').trim();
    if (!name) { toast(t('msg.nameRequired'),'warn'); return; }
    var qty = round2(num($('#fQty').value));
    if (qty <= 0 || Math.round(qty*4) !== qty*4) { toast(t('msg.invalidQty'),'warn'); return; }
    var data = { name:name, nameHi:($('#fNameHi').value||'').trim(), nameGu:($('#fNameGu').value||'').trim(), mobile:($('#fMobile').value||'').trim(), address:($('#fAddress').value||'').trim(), defaultQty:qty, rate:num($('#fRate').value), effectiveFrom:$('#fEffective').value || isoDate(new Date()), rounding:$('#fRounding').value, showUpiQr:$('#fQr').checked };
    upsertCustomer(data, id || null);
    closeSheet(); toast(t('msg.saved'),'ok'); render();
  }

  function openPauseForm(customerId) {
    var c = customerId ? customerById(customerId) : null;
    var options = activeCustomers().map(function(x){ return '<label class="check-row"><input type="checkbox" name="pauseC" value="' + escapeHtml(x.id) + '"' + (c && x.id===c.id ? ' checked':'') + '><span>' + escapeHtml(displayName(x)) + '</span></label>'; }).join('');
    openSheet({ eyebrow:t('eyebrow.people'), title:t('sheet.pause'), sub:c?displayName(c):t('form.customers'),
      body:'<div class="form-grid">' + field('pStart','date',t('form.startDate'), selectedDate) + field('pEnd','date',t('form.endDate'), selectedDate) + field('pNote','text',t('common.notes'), '', true) + '</div><div class="field"><span class="field-label">' + t('form.customers') + '</span><div class="check-list">' + options + '</div></div>',
      foot:'<button class="btn btn-outline" data-action="close-sheet">' + t('common.cancel') + '</button><button class="btn btn-primary" data-action="save-pause">' + icon('save') + '<span>' + t('common.save') + '</span></button>' });
  }
  function savePauseForm() {
    var start = $('#pStart').value, end = $('#pEnd').value;
    if (!start || !end || end < start) { toast(t('msg.invalidDate'),'warn'); return; }
    var ids = $$('input[name="pauseC"]:checked').map(function(i){ return i.value; });
    if (!ids.length) { toast(t('msg.nameRequired'),'warn'); return; }
    addPause(ids, start, end, ($('#pNote').value||'').trim());
    closeSheet(); toast(t('msg.pause'),'ok'); render();
  }

  function openPaymentForm(customerId) {
    var c = customerId ? customerById(customerId) : activeCustomers()[0];
    var options = activeCustomers().map(function(x){ return '<option value="' + escapeHtml(x.id) + '"' + (c && x.id===c.id?' selected':'') + '>' + escapeHtml(displayName(x)) + '</option>'; }).join('');
    openSheet({ eyebrow:t('eyebrow.money'), title:t('sheet.payment'), sub:c?displayName(c):'',
      body:'<div class="form-grid">' +
        '<label class="field field-full"><span class="field-label">' + t('common.name') + '</span><select class="input" id="payCustomer">' + options + '</select></label>' +
        field('payAmount','number',t('common.amount'), '') + field('payDate','date',t('common.date'), isoDate(new Date())) +
        '<label class="field"><span class="field-label">' + t('common.mode') + '</span><select class="input" id="payMode"><option value="cash">Cash</option><option value="upi">UPI</option><option value="other">Other</option></select></label>' +
        field('payRef','text',t('common.reference'), '') +
      '</div>',
      foot:'<button class="btn btn-outline" data-action="close-sheet">' + t('common.cancel') + '</button><button class="btn btn-primary" data-action="save-payment">' + icon('save') + '<span>' + t('common.save') + '</span></button>' });
  }
  function savePaymentForm() {
    var cid = $('#payCustomer').value; var amt = num($('#payAmount').value); var date = $('#payDate').value;
    if (!cid || amt <= 0 || !date) { toast(t('msg.invalidDate'),'warn'); return; }
    // try to attach to draft/finalised bill for that month
    var bill = S.bills.find(function(b){ return b.customerId===cid && b.periodStart===monthStart(monthKey(date)) && b.status!=='void'; });
    recordPayment({ customerId:cid, amount:amt, paidOn:date, mode:$('#payMode').value, reference:($('#payRef').value||'').trim(), billId: bill?bill.id:null });
    closeSheet(); render();
  }

  function openDaySheet(customerId, date) {
    var c = customerById(customerId); if(!c) return;
    var st = resolveState(c, date);
    var extras = st.extras || [];
    openSheet({ eyebrow:t('eyebrow.daily'), title:t('sheet.day'), sub:displayName(c) + ' · ' + formatDate(date),
      body:'<div class="form-grid">' +
        '<label class="field field-full"><span class="field-label">' + t('day.status') + '</span><select class="input" id="dayStatus"><option value="delivered"' + (st.status==='delivered'?' selected':'') + '>' + t('status.delivered') + '</option><option value="skipped"' + (st.status==='skipped'?' selected':'') + '>' + t('status.skipped') + '</option><option value="paused"' + (st.status==='paused'?' selected':'') + '>' + t('status.paused') + '</option></select></label>' +
        field('dayQty','number',t('day.qty'), st.qty || scheduledQtyFor(c,date)) +
        field('dayNote','text',t('day.note'), st.entry?st.entry.note:'', true) +
      '</div>' +
      (extras.length ? '<div class="sheet-section"><h3 class="section-title">' + t('status.extra') + '</h3><div class="mini-list">' + extras.map(function(e){ return '<div class="mini-row"><div><strong>' + escapeHtml(litres(e.qty)) + '</strong><span class="mini-sub">' + escapeHtml(e.note||'') + '</span></div><button class="icon-btn" data-action="remove-extra" data-id="' + escapeHtml(e.id) + '" data-cid="' + escapeHtml(c.id) + '" data-date="' + escapeHtml(date) + '"><span class="material-symbols-outlined">delete</span></button></div>'; }).join('') + '</div></div>' : ''),
      foot:'<button class="btn btn-outline" data-action="close-sheet">' + t('common.cancel') + '</button><button class="btn btn-primary" data-action="save-day" data-cid="' + escapeHtml(customerId) + '" data-date="' + escapeHtml(date) + '">' + icon('save') + '<span>' + t('day.save') + '</span></button>' });
  }

  function openExtraForm(customerId, date) {
    var c = customerById(customerId); if(!c) return;
    openSheet({ eyebrow:t('eyebrow.daily'), title:t('sheet.extra'), sub:displayName(c) + ' · ' + formatDate(date),
      body:'<div class="form-grid">' + field('exQty','number','Extra quantity (L)', 0.5) + field('exNote','text',t('common.notes'), '', true) + '</div>',
      foot:'<button class="btn btn-outline" data-action="close-sheet">' + t('common.cancel') + '</button><button class="btn btn-primary" data-action="save-extra" data-cid="' + escapeHtml(customerId) + '" data-date="' + escapeHtml(date) + '">' + icon('save') + '<span>' + t('common.save') + '</span></button>' });
  }

  function openSyncSheet() {
    var s = syncState();
    var body = '<div class="sync-detail"><div class="sync-state-line">' + statusChip(s.state==='synced'?'delivered':s.state==='offline'?'skipped':s.state==='error'?'skipped':'pending', s.text) + '</div>' +
      '<p class="muted">' + t('sync.sheetNote') + '</p>' +
      '<div class="sync-stats"><div class="sync-stat"><span class="metric-label">' + t('set.outbox') + '</span><strong class="tnum">' + S.outbox.length + '</strong></div><div class="sync-stat"><span class="metric-label">' + t('set.lastSync') + '</span><strong>' + (S.lastSyncAt?escapeHtml(formatDateTime(S.lastSyncAt)):t('set.never')) + '</strong></div></div>' +
      '<h3 class="section-title">' + t('sync.queue') + '</h3>' +
      (S.outbox.length ? '<div class="mini-list">' + S.outbox.slice(0,20).map(function(o){ return '<div class="mini-row"><div><strong>' + escapeHtml(o.entity) + '</strong><span class="mini-sub">' + escapeHtml(o.op) + ' · ' + escapeHtml(formatDateTime(o.createdAt)) + '</span></div></div>'; }).join('') + '</div>' : '<p class="muted">' + t('sync.empty') + '</p>') +
      '</div>';
    openSheet({ eyebrow:t('eyebrow.config'), title:t('sheet.sync'), sub:S.vendor.businessName, body:body,
      foot:'<button class="btn btn-outline" data-action="close-sheet">' + t('common.close') + '</button><button class="btn btn-primary" data-action="sync-now">' + icon('sync') + '<span>' + t('set.syncNow') + '</span></button>' });
  }

  /* ---- events ---- */
  function bindRouteEvents() {
    var input = $('#customerSearch');
    if (input) {
      input.addEventListener('input', function(e){ customerSearch = e.target.value; var grid = $('#customerGrid'); if(grid){ var q=customerSearch.trim().toLowerCase(); var list=S.customers.filter(function(c){return !!c.isArchived===showArchived;}).filter(function(c){return !q||(c.name||'').toLowerCase().indexOf(q)>=0||(c.nameHi||'').toLowerCase().indexOf(q)>=0||(c.nameGu||'').toLowerCase().indexOf(q)>=0||(c.mobile||'').toLowerCase().indexOf(q)>=0;}).sort(function(a,b){return (a.routeOrder||0)-(b.routeOrder||0)||displayName(a).localeCompare(displayName(b));}); grid.innerHTML = list.map(customerCardHtml).join('') || emptyState('group', t('cust.empty')); } });
    }
  }

  function handleAction(action, el) {
    var cid = el.getAttribute('data-cid');
    var id = el.getAttribute('data-id');
    var date = el.getAttribute('data-date');
    switch(action) {
      case 'prev-day': selectedDate = addDays(selectedDate,-1); render(); break;
      case 'next-day': selectedDate = addDays(selectedDate,1); render(); break;
      case 'pick-today': selectedDate = isoDate(new Date()); render(); break;
      case 'mark-delivered': {
        var c = customerById(cid); if(!c) return;
        var st = resolveState(c, selectedDate);
        var qty = st.qty || scheduledQtyFor(c, selectedDate);
        upsertRegularEntry(cid, selectedDate, 'delivered', qty); toast(t('msg.marked'),'ok'); render(); break;
      }
      case 'mark-skipped': upsertRegularEntry(cid, selectedDate, 'skipped', 0); toast(t('msg.marked'),'ok'); render(); break;
      case 'mark-paused': upsertRegularEntry(cid, selectedDate, 'paused', 0); toast(t('msg.marked'),'ok'); render(); break;
      case 'qty-inc': {
        var c=customerById(cid); if(!c) break; var st=resolveState(c,selectedDate); var q=round2((st.status==='skipped'||st.status==='paused'?0:num(st.qty||scheduledQtyFor(c,selectedDate)))+0.25);
        upsertRegularEntry(cid, selectedDate, 'delivered', q); render(); break;
      }
      case 'qty-dec': {
        var c=customerById(cid); if(!c) break; var st=resolveState(c,selectedDate); var base = (st.status==='skipped'||st.status==='paused')?scheduledQtyFor(c,selectedDate):num(st.qty||scheduledQtyFor(c,selectedDate));
        var q=round2(Math.max(0.25, base-0.25)); upsertRegularEntry(cid, selectedDate, 'delivered', q); render(); break;
      }
      case 'add-extra': openExtraForm(cid, selectedDate); break;
      case 'mark-rest': {
        if (isFuture(selectedDate)) { toast(t('msg.future'),'warn'); break; }
        var n=0; activeCustomers().forEach(function(c){ var st=resolveState(c,selectedDate); if(st.entry) return; if(st.status==='paused') return; upsertRegularEntry(c.id, selectedDate,'delivered', st.qty||scheduledQtyFor(c,selectedDate)); n++; });
        toast(t('msg.rest',{n:n}), 'ok'); render(); break;
      }
      case 'go-customers-add': setRoute('customers'); openCustomerForm(null); break;
      case 'show-active': showArchived=false; render(); break;
      case 'show-archived': showArchived=true; render(); break;
      case 'open-customer': openCustomerSheet(cid); break;
      case 'edit-customer': openCustomerForm(cid); break;
      case 'pause-customer': openPauseForm(cid); break;
      case 'payment-customer': openPaymentForm(cid); break;
      case 'toggle-archive': toggleArchive(cid); toast(t('msg.saved'),'ok'); render(); break;
      case 'generate-one': generateBills(calendarMonth || selectedMonth, [cid]); refreshCustomerSheet(cid); render(); break;
      case 'cal-prev': calendarMonth = addMonths(calendarMonth,-1); refreshCustomerSheet(cid); break;
      case 'cal-next': calendarMonth = addMonths(calendarMonth,1); refreshCustomerSheet(cid); break;
      case 'calendar-day': openDaySheet(cid, date); break;
      case 'save-day': {
        var status=$('#dayStatus').value; var qty=num($('#dayQty').value); if(status==='delivered' && (qty<=0 || Math.round(qty*4)!==qty*4)){ toast(t('msg.invalidQty'),'warn'); break; }
        upsertRegularEntry(cid, date, status, status==='delivered'?qty:0, ($('#dayNote').value||'').trim());
        closeSheet(); toast(t('msg.saved'),'ok'); render(); break;
      }
      case 'save-extra': {
        var qty=num($('#exQty').value); if(qty<=0 || Math.round(qty*4)!==qty*4){ toast(t('msg.invalidQty'),'warn'); break; }
        addExtraDelivery(cid, date, qty, ($('#exNote').value||'').trim()); closeSheet(); toast(t('msg.saved'),'ok'); render(); break;
      }
      case 'remove-extra': removeExtra(id); toast(t('msg.saved'),'ok'); if(cid) refreshCustomerSheet(cid); render(); break;
      case 'cancel-pause': cancelPause(id); toast(t('msg.saved'),'ok'); if(cid) refreshCustomerSheet(cid); render(); break;
      case 'open-bill': openBillSheet(id); break;
      case 'finalise-bill':
        if (!confirm(t('msg.confirmFinalise'))) break;
        finaliseBill(id); closeSheet(); render(); break;
      case 'open-statement': openStatementSheet(id); break;
      case 'download-statement': downloadStatement(id); break;
      case 'share-statement': shareStatement(id); break;
      case 'share-whatsapp': shareWhatsApp(id); break;
      case 'bill-prev': selectedMonth = addMonths(selectedMonth,-1); render(); break;
      case 'bill-next': selectedMonth = addMonths(selectedMonth,1); render(); break;
      case 'generate-all': generateBills(selectedMonth, null); render(); break;
      case 'open-outstanding': openOutstandingSheet(); break;
      case 'close-sheet': closeSheet(); break;
      case 'save-customer': saveCustomerForm(id); break;
      case 'save-pause': savePauseForm(); break;
      case 'save-payment': savePaymentForm(); break;
      case 'delete-payment': deletePayment(id); toast(t('msg.saved'),'ok'); if(cid) refreshCustomerSheet(cid); render(); break;
      case 'save-profile': {
        S.vendor.name = $('#setName').value.trim(); S.vendor.businessName = $('#setBiz').value.trim(); S.vendor.mobile = $('#setMobile').value.trim();
        S.vendor.upiId = $('#setUpi').value.trim(); S.vendor.address = $('#setAddress').value.trim();
        saveState(); toast(t('msg.saved'),'ok'); render(); break;
      }
      case 'save-settings': {
        S.vendor.language = $('#setLang').value; S.settings.rounding = $('#setRounding').value; S.settings.theme = $('#setTheme').value;
        S.settings.showUpiQr = $('#setShowQr').checked; S.vendor.footer = $('#setFooter').value.trim();
        applyTheme(); saveState(); toast(t('msg.saved'),'ok'); render(); break;
      }
      case 'sync-now': syncNow(false); render(); break;
      case 'export-json': downloadFile('smart-milk-backup.json', JSON.stringify(S, null, 2), 'application/json'); toast(t('msg.exported'),'ok'); break;
      case 'export-csv': {
        var csv = 'Name,Mobile,Address,DefaultQty,Rate,Outstanding\n' + S.customers.map(function(c){ return [c.name,c.mobile||'',c.address||'',c.defaultQty, rateFor(c.id,isoDate(new Date())), customerOutstanding(c.id)].map(function(v){ return '"'+String(v==null?'':v).replace(/"/g,'""')+'"'; }).join(','); }).join('\n');
        downloadFile('smart-milk-customers.csv', csv, 'text/csv;charset=utf-8'); toast(t('msg.exported'),'ok'); break;
      }
      case 'reset-data':
        if (!confirm(t('msg.confirmReset'))) break;
        localStorage.removeItem(STORAGE_KEY); S = seedState(); closeSheet(); toast(t('msg.reset'),'ok'); setRoute('today'); break;
    }
  }

  document.addEventListener('click', function (e) {
    var actionEl = e.target.closest('[data-action]');
    if (actionEl) { e.preventDefault(); handleAction(actionEl.getAttribute('data-action'), actionEl); return; }
    var routeEl = e.target.closest('[data-route]');
    if (routeEl) { e.preventDefault(); setRoute(routeEl.getAttribute('data-route')); return; }
    if (e.target.id === 'overlayBackdrop') closeSheet();
  });

  document.addEventListener('input', function(e){
    if (e.target && e.target.id === 'setOfflineSim') { S.settings.offlineSimulated = e.target.checked; saveState(); updateSyncUI(); if(S.settings.offlineSimulated) toast(t('msg.offline'),'warn'); else syncNow(true); }
    if (e.target && (e.target.id === 'fName' || e.target.id === 'fNameHi' || e.target.id === 'fNameGu')) updateNamePreview();
  });

  document.addEventListener('keydown', function(e){ if(e.key === 'Escape') closeSheet(); });

  function applyTheme() {
    var theme = S.settings.theme || 'light';
    document.documentElement.classList.toggle('dark', theme === 'dark');
    var ico = $('#themeIco'); if (ico) ico.textContent = theme === 'dark' ? 'light_mode' : 'dark_mode';
    var meta = document.querySelector('meta[name="theme-color"]'); if(meta) meta.content = theme === 'dark' ? '#111415' : '#0F5C6E';
  }

  function bindTopbar() {
    $('#langBtn').addEventListener('click', function(){
      var langs = ['en','hi','gu']; var idx = langs.indexOf(S.vendor.language||'en'); S.vendor.language = langs[(idx+1)%langs.length]; saveState(); applyI18nStatic(); render(); toast(S.vendor.language.toUpperCase(), 'ok');
    });
    $('#themeBtn').addEventListener('click', function(){ S.settings.theme = S.settings.theme === 'dark' ? 'light':'dark'; applyTheme(); saveState(); render(); });
    $('#syncPill').addEventListener('click', openSyncSheet);
    $('#syncPillSide').addEventListener('click', openSyncSheet);
    $('#syncPillSide').addEventListener('keydown', function(e){ if(e.key==='Enter'||e.key===' ') { e.preventDefault(); openSyncSheet(); }});
    $('#sheetClose').addEventListener('click', closeSheet);
  }

  function init() {
    S = loadState();
    applyTheme();
    bindTopbar();
    window.addEventListener('online', function(){ updateSyncUI(); syncNow(true); });
    window.addEventListener('offline', function(){ updateSyncUI(); });
    window.addEventListener('hashchange', function(){
      var h = (location.hash||'').replace('#','');
      if (['today','customers','billing','settings'].indexOf(h)>=0) { currentRoute = h; render(); }
    });
    var h = (location.hash||'').replace('#','');
    if (['today','customers','billing','settings'].indexOf(h)>=0) currentRoute = h;
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
