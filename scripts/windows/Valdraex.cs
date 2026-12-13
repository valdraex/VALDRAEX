using System;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("VALDRÆX")]
[assembly: AssemblyDescription("Discipline & Trading OS • Pirate King Edition")]
[assembly: AssemblyProduct("VALDRÆX")]
[assembly: AssemblyVersion("1.2.1.0")]
[assembly: AssemblyInformationalVersion("1.2.1+alarm")]

internal static class Program {
    internal static readonly string Home=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"VALDRAEX");
    internal static bool Test;
    internal static string Runtime;
    internal static string LocalSite;

    static byte[] Resource(string name){
        using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
        using(var bytes=new MemoryStream()){
            if(stream==null)throw new FileNotFoundException(name);
            stream.CopyTo(bytes);
            return bytes.ToArray();
        }
    }
    static Assembly Resolve(object sender,ResolveEventArgs args){
        string name=new AssemblyName(args.Name).Name;
        if(name=="Microsoft.Web.WebView2.Core"||name=="Microsoft.Web.WebView2.WinForms")
            return Assembly.Load(Resource(name+".dll"));
        return null;
    }
    static string Install(string folder,string name,string resource){
        byte[] bytes=Resource(resource);
        using(var hash=SHA256.Create()){
            string key=BitConverter.ToString(hash.ComputeHash(bytes)).Replace("-","");
            string dir=Path.Combine(folder,key);
            Directory.CreateDirectory(dir);
            string path=Path.Combine(dir,name);
            if(!File.Exists(path)){
                string staging=path+"."+Guid.NewGuid().ToString("N")+".tmp";
                File.WriteAllBytes(staging,bytes);
                try{File.Move(staging,path);}
                catch(IOException){if(!File.Exists(path))throw;File.Delete(staging);}
            }
            using(var file=File.OpenRead(path)){
                if(BitConverter.ToString(hash.ComputeHash(file)).Replace("-","")!=key)
                    throw new IOException("The local application file did not pass its integrity check: "+path);
            }
            return dir;
        }
    }
    internal static void Log(string message){
        if(Test)File.AppendAllText(Path.Combine(Path.GetTempPath(),"VALDRAEX-test-"+System.Diagnostics.Process.GetCurrentProcess().Id+".log"),message+Environment.NewLine);
    }
    [STAThread]
    public static int Main(string[] args){
        Test=Array.IndexOf(args,"--self-test")>=0;
        AppDomain.CurrentDomain.AssemblyResolve+=Resolve;
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try{
            Runtime=Install(Path.Combine(Home,"Runtime"),"WebView2Loader.dll","WebView2Loader.dll");
            LocalSite=Install(Path.Combine(Home,"App"),"index.html","offline.html");
            Install(Path.Combine(Home,"Notices"),"ThirdPartyNotices.txt","notices.txt");
            Application.Run(new DesktopWindow(Array.IndexOf(args,"--offline")>=0));
            return Environment.ExitCode;
        }catch(Exception e){
            if(Test)Log(e.ToString());
            else MessageBox.Show(e.Message,"VALDRÆX could not start",MessageBoxButtons.OK,MessageBoxIcon.Error);
            return 1;
        }
    }
    internal static string Notices(){return Encoding.UTF8.GetString(Resource("notices.txt"));}
}

internal sealed class DesktopWindow : Form {
    const string Live="https://valdraex-discipline-os.vercel.app/";
    const string Offline="https://workspace.valdraex.invalid/index.html";
    readonly WebView2 view;
    readonly FlowLayoutPanel bar;
    readonly Button live,local,reload;
    readonly Label status;
    readonly bool startOffline;
    readonly Timer alarm=new Timer {Interval=250};
    long deadline, nextBell;
    int bells;
    bool offline,ready,full;
    FormWindowState beforeFull;
    readonly Color gold=Color.FromArgb(235,202,142);
    readonly Color ink=Color.FromArgb(12,12,15);

    Button ControlButton(string text,Action action){
        var b=new Button {Text=text,AutoSize=true,Height=31,FlatStyle=FlatStyle.Flat,ForeColor=Color.Gainsboro,
            Padding=new Padding(7,0,7,0),Margin=new Padding(2,2,2,2),Cursor=Cursors.Hand,UseVisualStyleBackColor=false};
        b.FlatAppearance.BorderSize=0;
        b.FlatAppearance.MouseOverBackColor=Color.FromArgb(47,43,37);
        b.Click+=(s,e)=>action();
        bar.Controls.Add(b);
        return b;
    }
    public DesktopWindow(bool openOffline){
        startOffline=openOffline;
        Text="VALDRÆX  •  Pirate King Edition";
        BackColor=ink;
        ForeColor=Color.White;
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        Font=new Font("Segoe UI",9);
        StartPosition=FormStartPosition.CenterScreen;
        AutoScaleMode=AutoScaleMode.Dpi;
        MinimumSize=new Size(640,480);
        Size=new Size(Math.Min(1440,Screen.PrimaryScreen.WorkingArea.Width), Math.Min(920,Screen.PrimaryScreen.WorkingArea.Height));
        if(Program.Test){Opacity=0;ShowInTaskbar=false;Environment.ExitCode=2;}
        view=new WebView2 {Dock=DockStyle.Fill,DefaultBackgroundColor=ink};
        bar=new FlowLayoutPanel {Dock=DockStyle.Top,AutoSize=true,WrapContents=false,BackColor=Color.FromArgb(20,20,23),Padding=new Padding(4,1,4,1)};
        Controls.Add(view);Controls.Add(bar);
        live=ControlButton("Live",()=>Switch(false));
        local=ControlButton("Offline",()=>Switch(true));
        reload=ControlButton("Reload",()=>{if(ready&&ConfirmNavigation())view.Reload();});
        ControlButton("Full screen",ToggleFull);
        ControlButton("About",About);
        status=new Label {Text="Opening…",AutoSize=true,Margin=new Padding(12,10,0,0),ForeColor=gold};
        bar.Controls.Add(status);
        alarm.Tick+=(s,e)=>CheckAlarm();
        FormClosed+=(s,e)=>alarm.Dispose();
        Shown+=async(s,e)=>await Start();
    }
    void Ring(){
        if(Program.Test){bells++;return;}
        System.Media.SystemSounds.Exclamation.Play();
    }
    void CheckAlarm(){
        long now=DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
        if(now<nextBell)return;
        if(now>=deadline+9500){alarm.Stop();return;}
        Ring();
        nextBell=now+2000;
    }
    void SetAlarm(object sender,CoreWebView2WebMessageReceivedEventArgs e){
        if(e.Source!=(offline?Offline:Live))return;
        string message;
        try{message=e.TryGetWebMessageAsString();}catch(ArgumentException){return;}
        if(message=="vx-focus:test"){Ring();return;}
        long end;
        if(message==null||!message.StartsWith("vx-focus:",StringComparison.Ordinal)||
           !long.TryParse(message.Substring(9),out end))return;
        long now=DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
        if(end!=0&&(end<now-1000||end>now+46*60000))return;
        alarm.Stop();
        deadline=nextBell=end;
        if(end!=0)alarm.Start();
    }
    void About(){
        using(var f=new Form{Text="About VALDRÆX",Size=new Size(670,480),StartPosition=FormStartPosition.CenterParent,Icon=Icon}){
            f.Controls.Add(new TextBox{Dock=DockStyle.Fill,Multiline=true,ReadOnly=true,ScrollBars=ScrollBars.Vertical,
                BackColor=ink,ForeColor=Color.AntiqueWhite,Font=Font,Text=("VALDRÆX  •  Pirate King Edition  1.2.1\n\nLive opens the published site. Sign in to access your cloud records.\nOffline keeps a separate workspace on this PC. Export your records from Settings.\nF11 toggles full screen. Use Ctrl + plus or minus to zoom.\n\n"+Program.Notices()).Replace("\r\n","\n").Replace("\n","\r\n")});
            f.ShowDialog(this);
        }
    }
    bool ConfirmNavigation(){
        return MessageBox.Show(this,"Unsaved edits may be lost. The offline workspace stays separate from your live account. Continue?",
            "VALDRÆX",MessageBoxButtons.OKCancel,MessageBoxIcon.Information)==DialogResult.OK;
    }
    void ToggleFull(){
        if(!full){beforeFull=WindowState;WindowState=FormWindowState.Normal;FormBorderStyle=FormBorderStyle.None;WindowState=FormWindowState.Maximized;}
        else{WindowState=FormWindowState.Normal;FormBorderStyle=FormBorderStyle.Sizable;WindowState=beforeFull;}
        full=!full;bar.Visible=!full;
    }
    protected override bool ProcessCmdKey(ref Message msg,Keys keyData){
        if(keyData==Keys.F11||(full&&keyData==Keys.Escape)){ToggleFull();return true;}
        return base.ProcessCmdKey(ref msg,keyData);
    }
    void Switch(bool target){
        if(!ready||target==offline||!ConfirmNavigation())return;
        Navigate(target);
    }
    void Navigate(bool target){
        offline=target;
        live.ForeColor=offline?Color.Gainsboro:gold;
        local.ForeColor=offline?gold:Color.Gainsboro;
        status.Text=offline?"Local data only":"Connecting…";
        view.CoreWebView2.Navigate(offline?Offline:Live);
    }
    async Task Start(){
        try{
            CoreWebView2Environment.SetLoaderDllFolderPath(Program.Runtime);
            string profile=Program.Test?Path.Combine(Path.GetTempPath(),"VALDRAEX-test-"+Guid.NewGuid().ToString("N")):Path.Combine(Program.Home,"Profile");
            var env=await CoreWebView2Environment.CreateAsync(null,profile);
            if(IsDisposed)return;
            await view.EnsureCoreWebView2Async(env);
            if(IsDisposed)return;
            var core=view.CoreWebView2;
            core.Settings.AreHostObjectsAllowed=false;
            core.Settings.IsStatusBarEnabled=false;
            core.Settings.IsSwipeNavigationEnabled=false;
            core.SetVirtualHostNameToFolderMapping(new Uri(Offline).Host,Program.LocalSite,CoreWebView2HostResourceAccessKind.Deny);
            core.NavigationStarting+=(s,e)=>{
                Uri u;
                if(!Uri.TryCreate(e.Uri,UriKind.Absolute,out u)||u.Scheme!="https"||!u.IsDefaultPort||
                   u.Host!=new Uri(offline?Offline:Live).Host)e.Cancel=true;
                else alarm.Stop();
            };
            core.WebMessageReceived+=SetAlarm;
            await core.AddScriptToExecuteOnDocumentCreatedAsync("if(window===window.top)window.vxNativeAlarm=true;");
            core.NewWindowRequested+=(s,e)=>{e.Handled=true;};
            core.NavigationCompleted+=(s,e)=>{
                if(IsDisposed)return;
                status.Text=e.IsSuccess?(offline?"Local data only":"Live site"):"Could not load. Retry or choose Offline.";
                if(!e.IsSuccess)Program.Log(e.WebErrorStatus.ToString());
            };
            core.ContainsFullScreenElementChanged+=(s,e)=>{if(core.ContainsFullScreenElement!=full)ToggleFull();};
            ready=true;
            Navigate(startOffline);
            if(Program.Test){
                await CheckPage(startOffline);
                Navigate(!startOffline);
                await CheckPage(!startOffline);
                Environment.ExitCode=0;
                Close();
            }
        }catch(Exception e){
            if(IsDisposed)return;
            if(Program.Test)Program.Log(e.ToString());
            else MessageBox.Show(this,e is WebView2RuntimeNotFoundException?
                "Microsoft Edge WebView2 Runtime is required. Install it from https://developer.microsoft.com/microsoft-edge/webview2/ and reopen VALDRÆX.":e.Message,
                "VALDRÆX could not open",MessageBoxButtons.OK,MessageBoxIcon.Error);
            Environment.ExitCode=1; Close();
        }
    }
    async Task CheckPage(bool isLocal){
        for(int i=0;i<140;i++){
            await Task.Delay(200);
            var script="location.href==='"+(isLocal?Offline:Live)+"' && !!document.querySelector('#cover[open]') && !!document.querySelector('.scorebox') && "+
                (isLocal?"!document.querySelector('[data-act=login]')":"!!document.querySelector('[data-act=login]')");
            if(await view.ExecuteScriptAsync(script)!="true")continue;
            await view.ExecuteScriptAsync("document.querySelector('.embark').click(); document.querySelector('[data-act=focus]').click()");
            if(await view.ExecuteScriptAsync("document.querySelector('.focus-clock')?.getAttribute('aria-label')==='25:00'")!="true")
                throw new Exception("Focus panel did not open");
            int initial=bells;
            await view.ExecuteScriptAsync("document.querySelector('[data-test-sound]').click();document.querySelector('[data-run]').click()");
            await Task.Delay(350);
            if(bells!=initial+1||!alarm.Enabled)throw new Exception("Desktop alarm was not armed");
            await view.ExecuteScriptAsync("document.querySelector('[data-run]').click()");
            await Task.Delay(250);
            if(alarm.Enabled)throw new Exception("Pause did not disarm the alarm");
            await view.ExecuteScriptAsync("window.chrome.webview.postMessage('vx-focus:'+(Date.now()+300))");
            await Task.Delay(1000);
            if(bells!=initial+2)throw new Exception("Desktop clock did not fire");
            await view.ExecuteScriptAsync("window.chrome.webview.postMessage('vx-focus:0')");
            await Task.Delay(250);
            if(alarm.Enabled)throw new Exception("Alarm did not stop");
            Program.Log((isLocal?"Offline":"Live")+" alarm preview, schedule, pause, clock and stop passed (sound suppressed)");
            await view.ExecuteScriptAsync("document.querySelector('#modal').close();document.querySelector('[data-act=shortcuts]').click();document.querySelector('.command-list [data-choice=\"1\"]').click()");
            for(int j=0;j<35;j++){
                await Task.Delay(120);
                if(await view.ExecuteScriptAsync("document.body.dataset.page==='Protocols' && !!document.querySelector('details.quest')")=="true"){
                    Program.Log((isLocal?"Offline":"Live")+" cover, dashboard, account mode, focus, quick access and protocols passed");return;
                }
            }
            throw new Exception("Could not open protocols");
        }
        throw new Exception("Page timeout: "+view.Source+" / "+status.Text);
    }
}
