import { useCallback, useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import { ToastProvider, useToast } from './components/ToastProvider';
import { AppShell } from './components/AppNavigation';
import { SplashScreen } from './features/auth/SplashScreen';
import { WelcomeScreen } from './features/auth/WelcomeScreen';
import { LoginScreen } from './features/auth/LoginScreen';
import { RegisterScreen } from './features/auth/RegisterScreen';
import { RecoveryPasswordModal } from './features/auth/RecoveryPasswordModal';
import { HomeScreen } from './features/home/HomeScreen';
import { OrderScreen } from './features/order/OrderScreen';
import { OrderSummaryScreen } from './features/order/OrderSummaryScreen';
import { TrackingScreen } from './features/track/TrackingScreen';
import { HistoryScreen } from './features/history/HistoryScreen';
import { OrderChatScreen } from './features/chat/OrderChatScreen';
import { NotificationScreen } from './features/notification/NotificationScreen';
import {
  ProfileScreen,
  type DeliveryAddressData,
  type EditProfileData,
} from './features/profile/ProfileScreen';
import { EditProfileScreen } from './features/profile/EditProfileScreen';
import { DeliveryAddressScreen } from './features/profile/DeliveryAddressScreen';
import type {
  AppRoute,
  ChatTarget,
  MainTab,
  OrderPrefill,
  OrderSummaryPayload,
} from './types/kube';

interface RouteEntry {
  route: AppRoute;
  orderPrefill?: OrderPrefill;
  orderSummary?: OrderSummaryPayload;
  trackOrderId?: string | number | null;
  chatTarget?: ChatTarget;
  editProfileData?: EditProfileData;
  deliveryAddressData?: DeliveryAddressData;
}

function KubeAppContent() {
  const { showToast } = useToast();
  const [stack, setStack] = useState<RouteEntry[]>([{ route: 'splash' }]);
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);

  const current = stack[stack.length - 1];

  const navigate = useCallback((entry: RouteEntry) => {
    setStack((prev) => [...prev, entry]);
  }, []);

  const replace = useCallback((entry: RouteEntry) => {
    setStack([entry]);
  }, []);

  const pop = useCallback(() => {
    setStack((prev) => {
      if (prev.length <= 1) return [{ route: 'home' }];
      return prev.slice(0, -1);
    });
  }, []);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setShowRecoveryModal(true);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleSplashFinish = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      replace({ route: 'home' });
    } else {
      replace({ route: 'welcome' });
    }
  }, [replace]);

  const handleSelectMainTab = (tab: MainTab) => {
    if (tab === 'home') {
      replace({ route: 'home' });
    } else if (tab === 'order') {
      replace({ route: 'order' });
    } else if (tab === 'track') {
      replace({ route: 'track' });
    } else if (tab === 'history') {
      replace({ route: 'history' });
    }
  };

  const renderScreen = () => {
    switch (current.route) {
      case 'splash':
        return <SplashScreen onFinish={handleSplashFinish} />;

      case 'welcome':
        return (
          <WelcomeScreen
            onRegister={() => navigate({ route: 'register' })}
            onLogin={() => navigate({ route: 'login' })}
          />
        );

      case 'login':
        return (
          <LoginScreen
            onBack={stack.length > 1 ? pop : undefined}
            onGoRegister={() => navigate({ route: 'register' })}
            onLoginSuccess={() => replace({ route: 'home' })}
          />
        );

      case 'register':
        return (
          <RegisterScreen
            onBack={stack.length > 1 ? pop : undefined}
            onGoLogin={() => replace({ route: 'login' })}
          />
        );

      case 'home':
        return (
          <AppShell
            currentTab="home"
            onSelectTab={handleSelectMainTab}
            onOpenProfile={() => navigate({ route: 'profile' })}
          >
            <HomeScreen
              onOpenNotifications={() => navigate({ route: 'notifications' })}
              onOpenProfile={() => navigate({ route: 'profile' })}
              onOpenOrder={(prefill) =>
                navigate({ route: 'order', orderPrefill: prefill })
              }
              onOpenHistory={() => navigate({ route: 'history' })}
              onOpenTrack={(orderId) =>
                navigate({ route: 'track', trackOrderId: orderId })
              }
              onOpenChat={(target) =>
                navigate({ route: 'chat', chatTarget: target })
              }
            />
          </AppShell>
        );

      case 'order':
        return (
          <AppShell
            currentTab="order"
            onSelectTab={handleSelectMainTab}
            onOpenProfile={() => navigate({ route: 'profile' })}
          >
            <OrderScreen
              prefill={current.orderPrefill}
              onBack={() =>
                stack.length > 1 ? pop() : replace({ route: 'home' })
              }
              onOrderCreated={(summary) =>
                navigate({ route: 'order_summary', orderSummary: summary })
              }
            />
          </AppShell>
        );

      case 'order_summary':
        return current.orderSummary ? (
          <OrderSummaryScreen
            payload={current.orderSummary}
            onBack={pop}
          />
        ) : (
          <AppShell
            currentTab="home"
            onSelectTab={handleSelectMainTab}
            onOpenProfile={() => navigate({ route: 'profile' })}
          >
            <HomeScreen
              onOpenNotifications={() => navigate({ route: 'notifications' })}
              onOpenProfile={() => navigate({ route: 'profile' })}
              onOpenOrder={(prefill) =>
                navigate({ route: 'order', orderPrefill: prefill })
              }
              onOpenHistory={() => navigate({ route: 'history' })}
              onOpenTrack={(orderId) =>
                navigate({ route: 'track', trackOrderId: orderId })
              }
              onOpenChat={(target) =>
                navigate({ route: 'chat', chatTarget: target })
              }
            />
          </AppShell>
        );

      case 'track':
        return (
          <AppShell
            currentTab="track"
            onSelectTab={handleSelectMainTab}
            onOpenProfile={() => navigate({ route: 'profile' })}
          >
            <TrackingScreen
              initialOrderId={current.trackOrderId}
              onBack={() =>
                stack.length > 1 ? pop() : replace({ route: 'home' })
              }
              onGoOrder={() => replace({ route: 'order' })}
              onOpenChat={(target) =>
                navigate({ route: 'chat', chatTarget: target })
              }
            />
          </AppShell>
        );

      case 'history':
        return (
          <AppShell
            currentTab="history"
            onSelectTab={handleSelectMainTab}
            onOpenProfile={() => navigate({ route: 'profile' })}
          >
            <HistoryScreen
              onOpenOrderSummary={(summary) =>
                navigate({ route: 'order_summary', orderSummary: summary })
              }
            />
          </AppShell>
        );

      case 'chat':
        return current.chatTarget ? (
          <OrderChatScreen target={current.chatTarget} onBack={pop} />
        ) : null;

      case 'notifications':
        return (
          <NotificationScreen
            onBack={pop}
            onOpenChat={(target) =>
              navigate({ route: 'chat', chatTarget: target })
            }
            onOpenTrack={(orderId) =>
              navigate({ route: 'track', trackOrderId: orderId })
            }
          />
        );

      case 'profile':
        return (
          <ProfileScreen
            onBack={() =>
              stack.length > 1 ? pop() : replace({ route: 'home' })
            }
            onEditProfile={(data) =>
              navigate({ route: 'edit_profile', editProfileData: data })
            }
            onEditAddress={(data) =>
              navigate({ route: 'delivery_address', deliveryAddressData: data })
            }
            onLoggedOut={() => replace({ route: 'login' })}
          />
        );

      case 'edit_profile':
        return current.editProfileData ? (
          <EditProfileScreen
            initialData={current.editProfileData}
            onBack={pop}
            onSaved={pop}
          />
        ) : null;

      case 'delivery_address':
        return current.deliveryAddressData ? (
          <DeliveryAddressScreen
            initialData={current.deliveryAddressData}
            onBack={pop}
            onSaved={pop}
          />
        ) : null;

      default:
        return null;
    }
  };

  return (
    <>
      {renderScreen()}
      {showRecoveryModal && (
        <RecoveryPasswordModal
          onCompleted={() => {
            setShowRecoveryModal(false);
            showToast(
              'Kata sandi berhasil diperbarui! Silakan login dengan kata sandi baru Anda.',
              'success',
            );
            replace({ route: 'login' });
          }}
        />
      )}
    </>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <KubeAppContent />
    </ToastProvider>
  );
}
