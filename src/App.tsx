
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Trips from "./pages/Trips";
import Expenses from "./pages/Expenses";
import AddExpense from "./pages/AddExpense";
import NotFound from "./pages/NotFound";

function App() {
  return (
    <BrowserRouter>
      <Navbar />

      <main className="app-container">
        <Routes>
          <Route path="/trips" element={<Trips />} />

          <Route path="/" element={<Expenses />} />

          <Route
            path="/expenses/new"
            element={<AddExpense />}
          />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}

export default App;
