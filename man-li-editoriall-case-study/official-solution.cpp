#include <bits/stdc++.h>

using namespace std;
typedef long long ll;
const int NMAX=3e5+5;
ll ans[NMAX],fr[NMAX];
set<ll> cnd;
vector<ll> edg[NMAX];
int main()
{
    ios_base::sync_with_stdio(false);
    cin.tie(0); cout.tie(0);
    ll n,m,global_mex=1;
    cin>>n>>m;
    for(ll i=1;i<=m;i++){
        ll u,v;
        cin>>u>>v;
        edg[max(u,v)].push_back(min(u,v));
    }
    for(ll i=1;i<=n;i++) cnd.insert(i);
    for(ll u=1;u<=n;u++){
        ll local_mex=n;
        for(auto it : edg[u]){
            --fr[ans[it]];
            if(fr[ans[it]]==0)
                cnd.insert(ans[it]);
        }
        ans[u]=*cnd.begin();
        cout<<ans[u]<<' ';

        fr[ans[u]]++;
        if(fr[ans[u]]==1) cnd.erase(ans[u]);
        for(auto it : edg[u]){
            ++fr[ans[it]];
            if(fr[ans[it]]==1) cnd.erase(ans[it]);
        }

        while(fr[global_mex]>0) global_mex++;
    }
    return 0;
}

