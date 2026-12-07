-- RN-14: sueldos en moneda original y en USD mensual.
-- Cotizaciones de open.er-api.com (ExchangeRate-API): requiere atribución y no se redistribuyen.
CREATE TABLE exchange_rate (
  currency     CHAR(3)        NOT NULL,
  rate_date    DATE           NOT NULL,
  -- Cuántas unidades de la moneda equivalen a 1 USD (ej. ARS 1450).
  units_per_usd NUMERIC(18, 6) NOT NULL CHECK (units_per_usd > 0),
  PRIMARY KEY (currency, rate_date)
);

ALTER TABLE job ADD COLUMN salary_usd_monthly NUMERIC(12, 2) CHECK (salary_usd_monthly >= 0);
