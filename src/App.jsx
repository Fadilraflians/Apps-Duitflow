import { useContext } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthContext } from './context/AuthContext';
import Onboarding from './screens/Onboarding';
import HomeDashboard from './screens/HomeDashboard';
import Analytics from './screens/Analytics';
import AddTransaction from './screens/AddTransaction';
import Goals from './screens/Goals';
import Profile from './screens/Profile';
import Login from './screens/Login';
import Register from './screens/Register';
import Transactions from './screens/Transactions';
import MoneyDetails from './screens/MoneyDetails';
import CashflowDetails from './screens/CashflowDetails';
import MonthlySummary from './screens/MonthlySummary';

function SignedIn() {
  const { user } = useContext(AuthContext);
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Onboarding />} />
      <Route element={<SignedIn />}>
        <Route path="/home" element={<HomeDashboard />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/add" element={<AddTransaction />} />
        <Route path="/goals" element={<Goals />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/transactions" element={<Transactions />} />
        <Route path="/monthly-summary" element={<MonthlySummary />} />
        <Route path="/money-details" element={<MoneyDetails />} />
        <Route path="/cashflow-details/:type" element={<CashflowDetails />} />
      </Route>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
