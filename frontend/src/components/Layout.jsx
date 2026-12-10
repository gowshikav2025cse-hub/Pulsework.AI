import { Link, NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import { useSocket } from "../context/SocketProvider";

export function SystemBanner() {
  return (
    <div className="h-[16px] border-b border-[#e4e7ef] bg-[#fbfcfe] text-center text-[8px] leading-[15px] text-[#8897b5]">
      SystemBanner: &nbsp; PulseWorks AI &nbsp; | &nbsp; development
    </div>
  );
}

export function PublicLayout() {
  return (
    <div className="min-h-screen bg-paper">
      <SystemBanner />
      <main className="flex min-h-[calc(100vh-16px)] items-center justify-center p-4">
        <Outlet />
      </main>
    </div>
  );
}

export function ProtectedRoute() {
  const { user, token } = useAuth();
  return user && token ? <Outlet /> : <Navigate to="/login" replace />;
}

export function RoleRoute({ role }) {
  const { user } = useAuth();
  return user?.role === role ? <Outlet /> : <Navigate to="/tasks" replace />;
}

function Navbar() {
  const { user, logout } = useAuth();
  const { notifications } = useSocket();
  const navigate = useNavigate();

  return (
    <header className="flex h-[30px] items-center gap-[18px] border-b border-[#dfe4ee] bg-[#f7f8fb] px-[14px]">
      <Link to="/tasks" className="w-[110px] shrink-0 text-[10px] font-bold text-[#252f49]">PulseWorks</Link>
      <input
        aria-label="Search tasks"
        placeholder="Search tasks"
        className="h-[22px] w-[165px] rounded-[3px] border border-[#dfe4ee] px-2 text-[9px] text-navy placeholder:text-[#9aa4b5]"
      />
      <Link
        to="/workspaces"
        className="whitespace-nowrap text-[9px] font-semibold text-[#344a70] hover:underline"
      >
        Workspaces
      </Link>
      <div className="ml-auto flex items-center gap-3">
        <button className="relative flex h-[19px] w-[19px] items-center justify-center rounded-[4px] border border-[#9eabc3] bg-white" aria-label="Notifications">
          <span className="h-[6px] w-[6px] rounded-[1px] border border-[#9aa5b8]" />
          {notifications.length > 0 && <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-burgundy" />}
        </button>
        <button
          className="flex h-[21px] w-[21px] items-center justify-center rounded-full bg-[#a7b6cb] text-[9px] font-bold text-white"
          aria-label="Log out"
          title="Log out"
          onClick={() => { logout(); navigate("/login"); }}
        >
          {user?.name?.[0]?.toUpperCase() || "G"}
        </button>
      </div>
    </header>
  );
}

function Sidebar() {
  const items = [
    ["/tasks", "Tasks"],
    ["/analytics", "Analytics"],
    ["/settings", "Settings"],
    ["/admin/members", "Admin"],
  ];

  return (
    <nav className="flex gap-2 border-b border-[#dfe4ee] bg-[#edf1f8] p-2 md:w-[124px] md:flex-col md:border-b-0 md:border-r">
      {items.map(([to, label]) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `flex h-[24px] w-full items-center rounded-[3px] border px-2 py-0 text-left text-[9px] font-semibold leading-[22px] ${
              isActive ? "border-[#2f4d82] bg-[#2f4d82] text-white" : "border-[#99a6bd] bg-white text-navy hover:bg-paper"
            }`
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export function AppLayout() {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-white">
      <SystemBanner />
      <Navbar />
      <div className="flex flex-1 flex-col md:flex-row">
        <Sidebar />
        <main className="min-w-0 flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function ActivityFeed() {
  const { activity } = useSocket();

  return (
    <aside className="relative w-full bg-white px-[10px] pt-[14px] xl:w-[154px] xl:shrink-0 xl:border-l xl:border-[#edf0f5]">
      <h2 className="mb-3 text-[8px] font-bold text-[#7f94ae]">Activity feed</h2>
      {activity.length === 0 ? (
        <p className="text-[8px] text-[#adb9c8]">Activity will appear here.</p>
      ) : (
        <ul className="space-y-2">
          {activity.map((item) => (
            <li key={item.id} className="flex gap-2">
              <span className="mt-[2px] h-[8px] w-[8px] shrink-0 rounded-full bg-[#9ba5b6]" />
              <div>
                <p className="text-[7px] leading-[10px] text-[#68758b]">{item.text}</p>
                <p className="text-[6px] text-[#9aa5b7]">{item.time}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <button
        aria-label="Next activity"
        className="absolute right-[-10px] top-[70px] z-10 flex h-[30px] w-[30px] items-center justify-center rounded-full bg-[#d0d7e3] text-lg text-white shadow-sm"
      >
        <span aria-hidden="true" className="-mt-[2px] ml-[1px]">&#8250;</span>
      </button>
    </aside>
  );
}
