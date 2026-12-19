
"use client";

import { useEffect, useState } from "react";

import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function Home() {
  // Dashboard KPI state
  const [metrics, setMetrics] = useState([
    { title: "Total Item Revenue", value: "Loading..." },
    { title: "Total Orders", value: "Loading..." },
    { title: "Total Customers", value: "Loading..." },
    { title: "Delivered Orders", value: "Loading..." },
    { title: "Average Order Value", value: "Loading..." },
  ]);

  // Chart data states
  const [salesData, setSalesData] = useState([]);
  const [productData, setProductData] = useState([]);
  const [customerData, setCustomerData] = useState([]);

  // Date filter states
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Loading and error states
  const [error, setError] = useState("");
  const [salesError, setSalesError] = useState("");
  const [salesLoading, setSalesLoading] = useState(true);

  // RetailIQ Analyst states
  const [analystQuestion, setAnalystQuestion] = useState("");
  const [analystAnswer, setAnalystAnswer] = useState(null);
  const [analystLoading, setAnalystLoading] = useState(false);
  const [analystError, setAnalystError] = useState("");

  // Fetch overview, product and customer data
  useEffect(() => {
    const fetchData = async (endpoint) => {
      const response = await fetch(
        `http://127.0.0.1:8000${endpoint}`
      );

      if (!response.ok) {
        throw new Error(`Request failed: ${endpoint}`);
      }

      return response.json();
    };

    // Overview metrics
    fetchData("/analytics/overview")
      .then((data) => {
        setMetrics([
          {
            title: "Total Item Revenue",
            value: `R$ ${data.total_revenue.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}`,
          },
          {
            title: "Total Orders",
            value: data.total_orders.toLocaleString("en-US"),
          },
          {
            title: "Total Customers",
            value: data.total_customers.toLocaleString("en-US"),
          },
          {
            title: "Delivered Orders",
            value: data.delivered_orders.toLocaleString("en-US"),
          },
          {
            title: "Average Order Value",
            value: `R$ ${data.average_order_value.toFixed(2)}`,
          },
        ]);
      })
      .catch((err) => {
        console.error("Overview error:", err);
        setError("Unable to load overview metrics.");
      });

    // Product performance
    fetchData("/analytics/product-performance")
      .then(setProductData)
      .catch((err) => {
        console.error("Product error:", err);
        setError("Unable to load product data.");
      });

    // Customer insights
    fetchData("/analytics/customer-insights")
      .then(setCustomerData)
      .catch((err) => {
        console.error("Customer error:", err);
        setError("Unable to load customer data.");
      });
  }, []);

  // Fetch sales data whenever date filters change
  useEffect(() => {
    const query = new URLSearchParams();

    if (startDate) {
      query.set("start_date", startDate);
    }

    if (endDate) {
      query.set("end_date", endDate);
    }

    const queryString = query.toString();

    const url = queryString
      ? `http://127.0.0.1:8000/analytics/sales-trend?${queryString}`
      : "http://127.0.0.1:8000/analytics/sales-trend";

    setSalesLoading(true);
    setSalesError("");

    fetch(url)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Unable to fetch sales data");
        }

        return response.json();
      })
      .then((data) => {
        setSalesData(data);
      })
      .catch((err) => {
        console.error("Sales error:", err);
        setSalesError("Unable to load sales data.");
        setSalesData([]);
      })
      .finally(() => {
        setSalesLoading(false);
      });
  }, [startDate, endDate]);

  // Format currency values
  const formatCurrency = (value) =>
    `R$ ${Number(value).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  // Format product category names
  const formatCategoryName = (category) => {
    const formatted = String(category).replaceAll("_", " ");

    if (formatted.toLowerCase() === "health beauty") {
      return "Health & Beauty";
    }

    return formatted.replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
  };

  // Format city names
  const formatCityName = (city) => {
    const formatted = String(city).toLowerCase();

    const cityNames = {
      "sao paulo": "São Paulo",
    };

    return (
      cityNames[formatted] ||
      formatted.replace(/\b\w/g, (letter) =>
        letter.toUpperCase()
      )
    );
  };

  // Format month values
  const formatMonth = (month) => {
    const [year, monthNumber] = String(month).split("-");

    const date = new Date(
      Number(year),
      Number(monthNumber) - 1
    );

    return date.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  };

  // Format AI-generated answers
  const renderAnalystAnswer = (answer, data) => {
    let formattedAnswer = answer || "";

    // Replace database category identifiers with readable names
    if (data?.category) {
      formattedAnswer = formattedAnswer
        .split(data.category)
        .join(formatCategoryName(data.category));
    }

    // Render bold and inline-code Markdown correctly
    return formattedAnswer
      .split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
      .map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={index}>
              {part.slice(2, -2)}
            </strong>
          );
        }

        if (part.startsWith("`") && part.endsWith("`")) {
          return (
            <code
              key={index}
              className="rounded bg-slate-200 px-1 py-0.5"
            >
              {part.slice(1, -1)}
            </code>
          );
        }

        return part;
      });
  };

  // Ask RetailIQ Analyst
  const askAnalyst = async (question = analystQuestion) => {
    if (!question.trim()) {
      setAnalystError("Please enter a question.");
      return;
    }

    setAnalystLoading(true);
    setAnalystError("");
    setAnalystAnswer(null);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/analyst/ask",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            question: question,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Unable to get an answer.");
      }

      const data = await response.json();
      setAnalystAnswer(data);
    } catch (error) {
      console.error("Analyst error:", error);
      setAnalystError(
        "Unable to connect to RetailIQ Analyst. Please try again."
      );
    } finally {
      setAnalystLoading(false);
    }
  };

  // Business insights derived from dashboard data
  const bestMonth =
    salesData.length > 0
      ? salesData.reduce((best, current) =>
          current.monthly_sales > best.monthly_sales
            ? current
            : best
        )
      : null;

  const topCategory =
    productData.length > 0 ? productData[0] : null;

  const topCity =
    customerData.length > 0 ? customerData[0] : null;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 md:flex">

      {/* Sidebar */}
      <aside className="w-full bg-slate-900 p-6 text-white md:min-h-screen md:w-64">
        <h1 className="text-2xl font-bold">RetailIQ</h1>

        <p className="mt-2 text-sm text-slate-400">
          Retail Intelligence Platform
        </p>

        <nav className="mt-10 space-y-4">
          <p className="rounded-lg bg-slate-700 p-3">Dashboard</p>
          <p className="p-3 text-slate-300">Sales Analytics</p>
          <p className="p-3 text-slate-300">Products</p>
          <p className="p-3 text-slate-300">Customers</p>
        </nav>
      </aside>

      {/* Main dashboard */}
      <main className="min-w-0 flex-1 p-6 md:p-10">

        <header className="mb-8">
          <h2 className="text-3xl font-bold">
            Dashboard Overview
          </h2>

          <p className="mt-2 text-slate-500">
            Monitor your retail business performance.
          </p>
        </header>

        {/* General API error */}
        {error && (
          <p className="mb-5 rounded-lg bg-red-100 p-4 text-red-700">
            {error}
          </p>
        )}

        {/* KPI cards */}
        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
          {metrics.map((metric) => (
            <div
              key={metric.title}
              className="rounded-xl bg-white p-6 shadow-sm"
            >
              <p className="text-sm text-slate-500">
                {metric.title}
              </p>

              <p className="mt-3 text-2xl font-bold">
                {metric.value}
              </p>

              {metric.title === "Total Item Revenue" && (
                <p className="mt-2 text-xs text-slate-400">
                  Based on product prices; excludes shipping charges.
                </p>
              )}
            </div>
          ))}
        </section>

        {/* Monthly sales trend */}
        <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">

          <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">

            <div>
              <h3 className="text-xl font-bold">
                Monthly Sales Trend
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Monthly revenue from order items
              </p>
            </div>

            {/* Date filters */}
            <div className="flex flex-wrap items-end gap-3">

              <div>
                <label className="mb-1 block text-xs text-slate-500">
                  Start date
                </label>

                <input
                  type="date"
                  value={startDate}
                  max={endDate || undefined}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="rounded-lg border border-slate-300 p-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-500">
                  End date
                </label>

                <input
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="rounded-lg border border-slate-300 p-2 text-sm"
                />
              </div>

              <button
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                }}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-100"
              >
                Reset
              </button>

            </div>
          </div>

          {/* Sales error */}
          {salesError && (
            <p className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
              {salesError}
            </p>
          )}

          {/* Sales chart */}
          <div className="h-80 w-full">

            {salesLoading ? (
              <p className="pt-10 text-center text-slate-500">
                Loading sales data...
              </p>
            ) : salesData.length > 0 ? (

              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={salesData}>
                  <CartesianGrid strokeDasharray="3 3" />

                  <XAxis
                    dataKey="month"
                    tickFormatter={formatMonth}
                  />

                  <YAxis
                    tickFormatter={(value) =>
                      `R$ ${(value / 1000).toFixed(0)}k`
                    }
                  />

                  <Tooltip
                    labelFormatter={(label) => formatMonth(label)}
                    formatter={(value) => [
                      formatCurrency(value),
                      "Monthly Sales",
                    ]}
                  />

                  <Line
                    type="monotone"
                    dataKey="monthly_sales"
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>

            ) : (
              <p className="pt-10 text-center text-slate-500">
                No sales data available for this date range.
              </p>
            )}

          </div>
        </section>

        {/* Business Insights */}
        <section className="mt-8">
          <div className="mb-4">
            <h3 className="text-xl font-bold">Business Insights</h3>
            <p className="mt-1 text-sm text-slate-500">
              Key observations from your retail data
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">

            {/* Best Sales Month */}
            <div className="rounded-xl border border-blue-100 bg-white p-6 shadow-sm">
              <p className="text-sm text-slate-500">Best Sales Month</p>

              {bestMonth ? (
                <>
                  <h4 className="mt-3 text-xl font-bold">
                    {formatMonth(bestMonth.month)}
                  </h4>

                  <p className="mt-2 text-lg font-semibold text-blue-600">
                    {formatCurrency(bestMonth.monthly_sales)}
                  </p>

                  <p className="mt-2 text-sm text-slate-500">
                    Highest monthly revenue in the selected period.
                  </p>
                </>
              ) : (
                <p className="mt-3 text-sm text-slate-500">
                  No sales data available.
                </p>
              )}
            </div>

            {/* Top Product Category */}
            <div className="rounded-xl border border-blue-100 bg-white p-6 shadow-sm">
              <p className="text-sm text-slate-500">Top Product Category</p>

              {topCategory ? (
                <>
                  <h4 className="mt-3 text-xl font-bold">
                    {formatCategoryName(topCategory.category)}
                  </h4>

                  <p className="mt-2 text-lg font-semibold text-blue-600">
                    {formatCurrency(topCategory.total_sales)}
                  </p>

                  <p className="mt-2 text-sm text-slate-500">
                    Highest revenue among the displayed categories.
                  </p>
                </>
              ) : (
                <p className="mt-3 text-sm text-slate-500">
                  Product data unavailable.
                </p>
              )}
            </div>

            {/* Top Customer City */}
            <div className="rounded-xl border border-blue-100 bg-white p-6 shadow-sm">
              <p className="text-sm text-slate-500">Top Customer City</p>

              {topCity ? (
                <>
                  <h4 className="mt-3 text-xl font-bold">
                    {formatCityName(topCity.city)}
                  </h4>

                  <p className="mt-2 text-lg font-semibold text-blue-600">
                    {formatCurrency(topCity.total_sales)}
                  </p>

                  <p className="mt-2 text-sm text-slate-500">
                    Highest revenue among the displayed cities.
                  </p>
                </>
              ) : (
                <p className="mt-3 text-sm text-slate-500">
                  Customer data unavailable.
                </p>
              )}
            </div>

          </div>
        </section>

        {/* RetailIQ AI Analyst */}
        <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">

          <div className="mb-5">
            <div className="flex items-center gap-2">
              <span className="text-2xl">✦</span>
              <h3 className="text-xl font-bold">RetailIQ Analyst</h3>
            </div>
          </div>

          {/* Question input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              askAnalyst();
            }}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="text"
              value={analystQuestion}
              onChange={(e) => setAnalystQuestion(e.target.value)}
              placeholder="Ask about revenue, products, cities or sales..."
              maxLength={500}
              className="min-w-0 flex-1 rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <button
              type="submit"
              disabled={analystLoading}
              className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {analystLoading ? "Analyzing..." : "Ask Analyst"}
            </button>
          </form>

          {/* Error message */}
          {analystError && (
            <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {analystError}
            </p>
          )}

          {/* Loading message */}
          {analystLoading && (
            <div className="mt-5 rounded-lg bg-blue-50 p-4">
              <p className="text-sm text-blue-700">
                Analyzing your retail data...
              </p>
            </div>
          )}

          {/* Analyst answer */}
          {analystAnswer && (
            <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-5">

              <div className="mb-3 flex items-center gap-2">
                <span className="text-lg">✦</span>
                <h4 className="font-bold text-slate-800">
                  Here's what I found
                </h4>
              </div>

              <p className="text-sm leading-7 text-slate-700">
                {renderAnalystAnswer(
                  analystAnswer.answer,
                  analystAnswer.data
                )}
              </p>

              {analystAnswer.data && (
                <div className="mt-4 rounded-lg bg-white p-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Retrieved Data
                  </p>

                  {Object.entries(analystAnswer.data).map(([key, value]) => (
                    <div
                      key={key}
                      className="flex flex-wrap justify-between gap-2 border-b border-slate-100 py-2 last:border-0"
                    >
                      <span className="text-sm capitalize text-slate-500">
                        {key.replaceAll("_", " ")}
                      </span>

                      <span className="text-sm font-semibold text-slate-800">
                        {key === "category"
                          ? formatCategoryName(value)
                          : key === "city"
                            ? formatCityName(value)
                            : key === "month"
                              ? formatMonth(value)
                              : [
                                  "total_sales",
                                  "total_revenue",
                                  "average_order_value",
                                ].includes(key)
                                ? formatCurrency(value)
                                : typeof value === "number"
                                  ? value.toLocaleString("en-US")
                                  : String(value)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

            </div>
          )}

        </section>

        {/* Product and customer analytics */}
        <section className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-2">

          {/* Product performance */}
          <div className="rounded-xl bg-white p-6 shadow-sm">

            <h3 className="text-xl font-bold">
              Top Product Categories
            </h3>

            <p className="mb-6 mt-1 text-sm text-slate-500">
              Categories ranked by total sales
            </p>

            <div className="h-96 w-full">
              {productData.length > 0 ? (

                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={productData}
                    layout="vertical"
                    margin={{ left: 20, right: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />

                    <XAxis
                      type="number"
                      tickFormatter={(value) =>
                        `R$ ${(value / 1000).toFixed(0)}k`
                      }
                    />

                    <YAxis
                      type="category"
                      dataKey="category"
                      width={135}
                      tick={{ fontSize: 11 }}
                      tickFormatter={formatCategoryName}
                    />

                    <Tooltip
                      labelFormatter={(label) =>
                        formatCategoryName(label)
                      }
                      formatter={(value) => [
                        formatCurrency(value),
                        "Total Sales",
                      ]}
                    />

                    <Bar
                      dataKey="total_sales"
                      fill="#2563eb"
                      radius={[0, 5, 5, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>

              ) : (
                <p className="pt-10 text-center text-slate-500">
                  Loading product data...
                </p>
              )}
            </div>
          </div>

          {/* Customer city insights */}
          <div className="rounded-xl bg-white p-6 shadow-sm">

            <h3 className="text-xl font-bold">
              Top Customer Cities
            </h3>

            <p className="mb-6 mt-1 text-sm text-slate-500">
              Cities ranked by total sales
            </p>

            <div className="h-96 w-full">
              {customerData.length > 0 ? (

                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={customerData}
                    layout="vertical"
                    margin={{ left: 20, right: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />

                    <XAxis
                      type="number"
                      tickFormatter={(value) =>
                        `R$ ${(value / 1000).toFixed(0)}k`
                      }
                    />

                    <YAxis
                      type="category"
                      dataKey="city"
                      width={110}
                      tick={{ fontSize: 11 }}
                      tickFormatter={formatCityName}
                    />

                    <Tooltip
                      labelFormatter={(label) =>
                        formatCityName(label)
                      }
                      formatter={(value) => [
                        formatCurrency(value),
                        "Total Sales",
                      ]}
                    />

                    <Bar
                      dataKey="total_sales"
                      fill="#0f766e"
                      radius={[0, 5, 5, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>

              ) : (
                <p className="pt-10 text-center text-slate-500">
                  Loading customer data...
                </p>
              )}
            </div>
          </div>

        </section>
      </main>
    </div>
  );
}
