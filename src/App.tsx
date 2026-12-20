import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { SpinExperiment } from './experiments/spin/SpinExperiment';
import { AirExperiment } from './experiments/air/AirExperiment';
import { TrajectoryExperiment } from './experiments/trajectory/TrajectoryExperiment';
import { WobbleExperiment } from './experiments/wobble/WobbleExperiment';
import { NumericsExperiment } from './experiments/numerics/NumericsExperiment';
import { CompleteExperiment } from './experiments/complete/CompleteExperiment';
import { Home } from './pages/Home';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="trajectory" element={<TrajectoryExperiment />} />
        <Route path="air" element={<AirExperiment />} />
        <Route path="spin" element={<SpinExperiment />} />
        <Route path="wobble" element={<WobbleExperiment />} />
        <Route path="numerics" element={<NumericsExperiment />} />
        <Route path="complete" element={<CompleteExperiment />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
