const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');
const { todayString } = require('./utils');

/**
 * Exporta los datos de perfiles a un archivo .xlsx.
 * @param {Array<{username, fullName, bio, followers, profileUrl}>} profiles
 * @param {string} outputDir
 * @returns {string} Ruta del archivo generado
 */
async function exportToExcel(profiles, outputDir = './output') {
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

  const filePath = path.join(outputDir, `instagram_psicologia_${todayString()}.xlsx`);
  const workbook = new ExcelJS.Workbook();

  workbook.creator = 'Instagram Scraper';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Cuentas Psicología', {
    pageSetup: { fitToPage: true, orientation: 'landscape' },
  });

  // ── Definición de columnas ──────────────────────────────────────────────────
  sheet.columns = [
    { header: 'N°',              key: 'index',      width: 6  },
    { header: 'Usuario',         key: 'username',   width: 28 },
    { header: 'Nombre Real',     key: 'fullName',   width: 30 },
    { header: 'Seguidores',      key: 'followers',  width: 16 },
    { header: 'Biografía',       key: 'bio',        width: 60 },
    { header: 'URL Perfil',      key: 'profileUrl', width: 45 },
    { header: 'Fecha Extracción',key: 'date',       width: 18 },
  ];

  // ── Estilos de encabezado ───────────────────────────────────────────────────
  const headerRow = sheet.getRow(1);
  headerRow.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4267B2' } };
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: false };
    cell.border = {
      bottom: { style: 'medium', color: { argb: 'FF2A4380' } },
    };
  });
  headerRow.height = 22;

  // ── Insertar datos ──────────────────────────────────────────────────────────
  const today = todayString();
  profiles.forEach((p, i) => {
    const row = sheet.addRow({
      index:      i + 1,
      username:   p.username    || '',
      fullName:   p.fullName    || '',
      followers:  p.followers   || 'N/D',
      bio:        p.bio         || '',
      profileUrl: p.profileUrl  || '',
      date:       today,
    });

    // Alternar color de filas
    const bgColor = i % 2 === 0 ? 'FFEEF2FF' : 'FFFFFFFF';
    row.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } };
      cell.alignment = { vertical: 'top', wrapText: true };
      cell.font = { size: 10 };
    });

    // URL como hipervínculo
    const urlCell = row.getCell('profileUrl');
    urlCell.value = { text: p.profileUrl, hyperlink: p.profileUrl };
    urlCell.font = { size: 10, color: { argb: 'FF0563C1' }, underline: true };
  });

  // ── Fila de totales ─────────────────────────────────────────────────────────
  const totalRow = sheet.addRow({
    index: '',
    username: `Total: ${profiles.length} cuentas`,
    fullName: '',
    followers: '',
    bio: '',
    profileUrl: '',
    date: '',
  });
  totalRow.getCell('username').font = { bold: true, size: 10 };
  totalRow.getCell('username').fill = {
    type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E1F2' },
  };

  // Congelar fila de encabezado
  sheet.views = [{ state: 'frozen', ySplit: 1 }];

  // Filtros automáticos
  sheet.autoFilter = { from: 'A1', to: 'G1' };

  await workbook.xlsx.writeFile(filePath);
  console.log(`[excel] Archivo generado: ${filePath}`);
  return filePath;
}

module.exports = { exportToExcel };
