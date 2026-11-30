"use client";
/**
 * Módulo de reportes con Material UI – Milisen Narváez
 * Evalúa la personalización: createTheme con el color institucional, tipografía y bordes,
 * y overrides de componentes. Datos reales enviados desde el servidor.
 */
import { useMemo, useState } from "react";
import {
  Box, Chip, CssBaseline, LinearProgress, Paper, Stack, Switch, FormControlLabel, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, TableSortLabel, ThemeProvider, Typography, createTheme,
} from "@mui/material";

export type FilaReporte = { codigo: string; materia: string; docente: string; estudiantes: number; promedio: number; asistencia: number };

export default function DemoMui({ filas }: { filas: FilaReporte[] }) {
  const [oscuro, setOscuro] = useState(false);
  const [orden, setOrden] = useState<"asc" | "desc">("desc");

  // Personalización del tema de Material UI con la identidad institucional.
  const tema = useMemo(
    () =>
      createTheme({
        palette: { mode: oscuro ? "dark" : "light", primary: { main: "#114068" }, secondary: { main: "#2b6ca3" } },
        shape: { borderRadius: 12 },
        typography: { fontFamily: "system-ui, Segoe UI, Roboto, sans-serif" },
        components: { MuiTableCell: { styleOverrides: { head: { fontWeight: 700 } } } },
      }),
    [oscuro],
  );

  const ordenadas = [...filas].sort((a, b) => (orden === "asc" ? a.promedio - b.promedio : b.promedio - a.promedio));

  return (
    <ThemeProvider theme={tema}>
      <CssBaseline enableColorScheme />
      <Paper sx={{ p: { xs: 2, md: 3 } }}>
        <Stack direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between", alignItems: { sm: "center" }, gap: 1, mb: 2 }}>
          <Typography variant="h6" component="h2">Reporte por materia</Typography>
          <FormControlLabel control={<Switch checked={oscuro} onChange={(e) => setOscuro(e.target.checked)} />} label="Tema oscuro de MUI" />
        </Stack>
        <TableContainer>
          <Table size="small" aria-label="Reporte de rendimiento por materia">
            <TableHead>
              <TableRow>
                <TableCell>Materia</TableCell>
                <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>Docente</TableCell>
                <TableCell align="right">Estudiantes</TableCell>
                <TableCell align="right" sortDirection={orden}>
                  <TableSortLabel active direction={orden} onClick={() => setOrden(orden === "asc" ? "desc" : "asc")}>
                    Promedio
                  </TableSortLabel>
                </TableCell>
                <TableCell sx={{ minWidth: 140 }}>Asistencia</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {ordenadas.map((f) => (
                <TableRow key={f.codigo} hover>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{f.codigo}</Typography>
                    <Typography variant="caption">{f.materia}</Typography>
                  </TableCell>
                  <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>{f.docente}</TableCell>
                  <TableCell align="right">{f.estudiantes}</TableCell>
                  <TableCell align="right">
                    <Chip size="small" label={f.promedio.toFixed(2)} color={f.promedio >= 7 ? "success" : "warning"} />
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <LinearProgress variant="determinate" value={f.asistencia} sx={{ flex: 1 }} aria-label={`Asistencia ${f.asistencia}%`} />
                      <Typography variant="caption">{f.asistencia}%</Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </ThemeProvider>
  );
}
