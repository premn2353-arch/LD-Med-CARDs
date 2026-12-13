import { jsPDF } from 'jspdf';

export function downloadMediIdCardPdf(card: {
  fullName: string;
  mediId: string;
  dateOfBirth: string;
  bloodGroup: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  cardIssuedAt: string;
  qrDataUrl?: string;
}) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [105, 165] });

  // Header band
  doc.setFillColor(15, 76, 129);
  doc.rect(0, 0, 165, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('LD Med-CARD', 10, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('LIFETIME DIGITAL MED CARD', 10, 18);

  doc.setFontSize(9);
  doc.text(`Issued: ${card.cardIssuedAt}`, 122, 14);

  // Body
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(card.fullName, 10, 38);

  doc.setTextColor(13, 148, 136);
  doc.setFont('courier', 'bold');
  doc.setFontSize(13);
  doc.text(card.mediId, 10, 47);

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Date of Birth', 10, 58);
  doc.text('Blood Group', 58, 58);
  doc.text('Emergency Contact', 10, 74);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(card.dateOfBirth || 'Not provided', 10, 64);
  doc.text(card.bloodGroup || 'Not specified', 58, 64);
  doc.text(`${card.emergencyContactName || 'Not set'} (${card.emergencyContactPhone || '-'})`, 10, 80);

  if (card.qrDataUrl) {
    doc.addImage(card.qrDataUrl, 'PNG', 118, 30, 36, 36);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Scan for Emergency Info', 119, 71);
  }

  // Footer privacy statement
  doc.setDrawColor(226, 232, 240);
  doc.line(10, 90, 155, 90);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Privacy Notice: This card does not expose private medical history. Clinical record access requires patient consent.',
    10,
    97
  );

  doc.save(`MEDI-ID-${card.mediId}.pdf`);
}

export function downloadPrescriptionPdf(rx: {
  id: string;
  patientMediId: string;
  doctorName: string;
  doctorQualification?: string;
  doctorRegistrationNumber?: string;
  hospitalName?: string;
  diagnosis: string;
  clinicalNotes?: string;
  prescriptionDate: string;
  medications: Array<{
    medicineName: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions?: string;
  }>;
}) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  doc.setFillColor(15, 76, 129);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('LD Med-CARD · Digital Prescription', 14, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Authored by ${rx.doctorName} ${rx.doctorQualification ? `(${rx.doctorQualification})` : ''}`, 14, 21);

  let y = 38;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Prescribing Clinician', 14, y);
  doc.text('Patient & Record Reference', 115, y);

  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(rx.doctorName, 14, y);
  doc.text(`Medi-ID: ${rx.patientMediId}`, 115, y);

  y += 5;
  doc.text(rx.hospitalName || 'Registered Clinical Practice', 14, y);
  doc.text(`Date Issued: ${rx.prescriptionDate}`, 115, y);

  y += 5;
  doc.text(`Reg. No: ${rx.doctorRegistrationNumber || 'Verified Clinician'}`, 14, y);
  doc.text(`Prescription Ref: ${rx.id.slice(0, 12)}`, 115, y);

  y += 10;
  doc.setDrawColor(226, 232, 240);
  doc.line(14, y, 196, y);
  y += 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Clinical Diagnosis', 14, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(rx.diagnosis, 14, y);

  if (rx.clinicalNotes) {
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Clinical Notes', 14, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    const wrapped = doc.splitTextToSize(rx.clinicalNotes, 180);
    doc.text(wrapped, 14, y);
    y += wrapped.length * 5;
  }

  y += 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Prescribed Medications (Rx)', 14, y);
  y += 7;

  rx.medications.forEach((med, idx) => {
    doc.setFillColor(248, 250, 252);
    doc.rect(14, y - 4, 182, 20, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`${idx + 1}. ${med.medicineName} — ${med.dosage}`, 18, y + 2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Frequency: ${med.frequency}   |   Duration: ${med.duration}`, 18, y + 8);
    if (med.instructions) {
      doc.text(`Instructions: ${med.instructions}`, 18, y + 13);
    }
    y += 24;
  });

  doc.setDrawColor(226, 232, 240);
  doc.line(14, 272, 196, 272);
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Generated via LD Med-CARD (Lifetime Digital Med Cards) · Digitally authored by the listed clinician. Do not alter dosage without clinical advice.',
    14,
    279
  );

  doc.save(`Prescription-${rx.patientMediId}-${rx.prescriptionDate}.pdf`);
}
