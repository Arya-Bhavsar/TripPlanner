import { BrowserRouter, Routes, Route, Navigate } from "react-router"
import Dashboard from "./components/layout/Dashboard";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
