"use client";
/** Material UI reports — Milisen Narváez. Customize university colors, typography, borders, and component overrides with real server-provided data. */
import { useMemo, useState } from "react";
import {
  Box, Chip, CssBaseline, LinearProgress, Paper, Stack, Switch, FormControlLabel, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, TableSortLabel, ThemeProvider, Typography, createTheme,
} from "@mui/material";

export type ReportRow = { code: string; course: string; teacher: string; students: number; average: number; attendance: number };

export default function MuiDemo({ rows }: { rows: ReportRow[] }) {
  const [dark, setDark] = useState(false);
  const [order, setOrder] = useState<"asc" | "desc">("desc");

  // Customize Material UI with university colors and typography.
  const theme = useMemo(
    () =>
      createTheme({
        palette: { mode: dark ? "dark" : "light", primary: { main: "#114068" }, secondary: { main: "#2b6ca3" } },
        shape: { borderRadius: 12 },
        typography: { fontFamily: "system-ui, Segoe UI, Roboto, sans-serif" },
        components: { MuiTableCell: { styleOverrides: { head: { fontWeight: 700 } } } },
      }),
    [dark],
  );

  const sortedRows = [...rows].sort((a, b) => (order === "asc" ? a.average - b.average : b.average - a.average));

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      <Paper sx={{ p: { xs: 2, md: 3 } }}>
        <Stack direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between", alignItems: { sm: "center" }, gap: 1, mb: 2 }}>
          <Typography variant="h6" component="h2">Course report</Typography>
          <FormControlLabel control={<Switch checked={dark} onChange={(e) => setDark(e.target.checked)} />} label="MUI dark theme" />
        </Stack>
        <TableContainer>
          <Table size="small" aria-label="Course performance report">
            <TableHead>
              <TableRow>
                <TableCell>Course</TableCell>
                <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>Teacher</TableCell>
                <TableCell align="right">Students</TableCell>
                <TableCell align="right" sortDirection={order}>
                  <TableSortLabel active direction={order} onClick={() => setOrder(order === "asc" ? "desc" : "asc")}>
                    Average
                  </TableSortLabel>
                </TableCell>
                <TableCell sx={{ minWidth: 140 }}>Attendance</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {sortedRows.map((f) => (
                <TableRow key={f.code} hover>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{f.code}</Typography>
                    <Typography variant="caption">{f.course}</Typography>
                  </TableCell>
                  <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>{f.teacher}</TableCell>
                  <TableCell align="right">{f.students}</TableCell>
                  <TableCell align="right">
                    <Chip size="small" label={f.average.toFixed(2)} color={f.average >= 7 ? "success" : "warning"} />
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <LinearProgress variant="determinate" value={f.attendance} sx={{ flex: 1 }} aria-label={`Attendance ${f.attendance}%`} />
                      <Typography variant="caption">{f.attendance}%</Typography>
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
