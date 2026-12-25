import 'vue';
import type { DialogProgrammatic } from '../components/dialog';
import type { LoadingProgrammatic } from '../components/loading';
import type { ModalProgrammatic } from '../components/modal';
import type { NotificationProgrammatic } from '../components/notification';
import type { SnackbarProgrammatic } from '../components/snackbar';
import type { ToastProgrammatic } from '../components/toast';
import type ConfigProgrammatic from './ConfigComponent';
declare module 'vue' {
    interface ComponentCustomProperties {
        $buefy: {
            config: typeof ConfigProgrammatic;
            /**
             * @deprecated No longer used. Message and notification progress intervals
             * are tracked per component instance (#4399).
             */
            globalNoticeInterval?: ReturnType<typeof setTimeout>;
            dialog: DialogProgrammatic;
            loading: LoadingProgrammatic;
            modal: ModalProgrammatic;
            notification: NotificationProgrammatic;
            snackbar: SnackbarProgrammatic;
            toast: ToastProgrammatic;
        };
    }
}
