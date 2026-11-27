
import { NavLink } from "react-router-dom";

function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar-container">
        <NavLink to="/trips" className="navbar-brand">
          Trip Splitter
        </NavLink>

        <nav className="navbar-links" aria-label="Main navigation">
          <NavLink
            to="/trips"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            My Trips
          </NavLink>

          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            Expenses
          </NavLink>

          <NavLink
            to="/expenses/new"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            Add Expense
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
