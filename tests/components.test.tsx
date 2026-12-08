import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExplorePanel } from '@/src/features/discovery/ExplorePanel';
import { MeasurementToolbar } from '@/src/features/measurement/MeasurementToolbar';
import { GlobeControlsHud } from '@/src/globe/controls/GlobeControlsHud';
import { WebGLFallbackAtlas } from '@/src/globe/WebGLFallbackAtlas';
import { landmarkService } from '@/src/services/landmarks/LandmarkService';
import { useExplorerStore } from '@/src/stores/useExplorerStore';

describe('Interactive UI Components', () => {
  beforeEach(() => {
    useExplorerStore.setState({
      measurementMode: 'off',
      measurementPoints: [],
      selectedLocation: null,
      pendingFlyTo: null,
      landmarks: landmarkService.getCuratedLandmarks(),
    });
  });

  it('navigates when valid coordinates are submitted in ExplorePanel', () => {
    render(<ExplorePanel />);
    const input = screen.getByLabelText(/Navigate by Coordinates/i);
    fireEvent.change(input, { target: { value: '-1.2921, 36.8219' } });
    fireEvent.click(screen.getByRole('button', { name: /Go/i }));

    const state = useExplorerStore.getState();
    expect(state.pendingFlyTo?.pose.latitude).toBeCloseTo(-1.2921, 4);
    expect(state.pendingFlyTo?.pose.longitude).toBeCloseTo(36.8219, 4);
    expect(state.selectedLocation?.name).toContain('-1.2921');
  });

  it('shows validation error for malformed coordinates in ExplorePanel', () => {
    render(<ExplorePanel />);
    const input = screen.getByLabelText(/Navigate by Coordinates/i);
    fireEvent.change(input, { target: { value: 'invalid-coords' } });
    fireEvent.click(screen.getByRole('button', { name: /Go/i }));

    expect(screen.getByText(/Enter valid coordinates/i)).toBeInTheDocument();
  });

  it('toggles measurement modes and computes geodesic path length', () => {
    render(<MeasurementToolbar />);
    fireEvent.click(screen.getByRole('button', { name: /Distance/i }));
    expect(useExplorerStore.getState().measurementMode).toBe('distance');

    act(() => {
      useExplorerStore.getState().addMeasurementPoint({
        id: 'p1',
        latitude: 0,
        longitude: 0,
      });
      useExplorerStore.getState().addMeasurementPoint({
        id: 'p2',
        latitude: 0,
        longitude: 1,
      });
    });

    expect(screen.getByText(/Points: 2/i)).toBeInTheDocument();
    expect(screen.getByText(/Path: 111/i)).toBeInTheDocument();
  });

  it('renders accessible 2D Atlas fallback when WebGL is unavailable', () => {
    render(<WebGLFallbackAtlas reason="Hardware acceleration disabled in test" />);
    expect(screen.getByText(/3D WebGL Rendering Unavailable/i)).toBeInTheDocument();
    fireEvent.click(screen.getByText('Mount Kenya'));
    expect(useExplorerStore.getState().selectedLocation?.name).toBe('Mount Kenya');
  });

  it('renders Share Current Location dialog via portal with working Decline and Allow Once actions', () => {
    const mockGetCurrentPosition = vi.fn((success: PositionCallback) => {
      success({
        coords: {
          latitude: -1.2921,
          longitude: 36.8219,
          accuracy: 10,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
          toJSON: () => ({}),
        },
        timestamp: Date.now(),
        toJSON: () => ({}),
      } as GeolocationPosition);
    });

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: mockGetCurrentPosition },
    });

    const globeRef = { current: null };
    render(
      <div className="pointer-events-none">
        <GlobeControlsHud globeRef={globeRef} />
      </div>
    );

    // Open prompt and click Decline
    fireEvent.click(screen.getByRole('button', { name: /Find my location/i }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveClass('pointer-events-auto');
    expect(screen.getByText(/Share Current Location/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Decline$/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Open prompt again and click Allow Once
    fireEvent.click(screen.getByRole('button', { name: /Find my location/i }));
    fireEvent.click(screen.getByRole('button', { name: /Allow Once/i }));

    expect(mockGetCurrentPosition).toHaveBeenCalledTimes(1);
    expect(useExplorerStore.getState().selectedLocation?.id).toBe('my_location');
    expect(useExplorerStore.getState().pendingFlyTo?.pose.latitude).toBeCloseTo(-1.2921, 4);
  });
});
